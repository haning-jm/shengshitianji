import { useState, useEffect, useMemo } from 'react';
import { useHexagramStore } from '@/store/hexagramStore';
import { hexagramDb, type HexagramRecord } from '@/core/hexagram/db';
import type { LunarInfo } from '@/core/hexagram/types';
import { toast } from '@/components/ui/toast';

interface GuaLiGuanLiProps {
  pageType: 'liuyao' | 'meihua';
  onLoad?: () => void;
}

export function GuaLiGuanLi({ pageType, onLoad }: GuaLiGuanLiProps) {
  const { records, loadRecords, deleteRecord, loadRecord } = useHexagramStore();
  const [search, setSearch] = useState('');
  const [searchMode, setSearchMode] = useState<'fuzzy' | 'exact' | 'prefix' | 'suffix'>('fuzzy');
  const [selectedRecord, setSelectedRecord] = useState<HexagramRecord | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 100;

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const handleLoadMore = async () => {
    await hexagramDb.ready;
    const nextPage = page + 1;
    const offset = nextPage * PAGE_SIZE;
    loadRecords(offset, PAGE_SIZE);
    setPage(nextPage);
  };

  const hasMore = records.length >= page * PAGE_SIZE;

  // 按页面类型过滤卦例
  const pageRecords = useMemo(() => {
    const expectedType = pageType === 'meihua' ? 'plumagram' : 'hexagram';
    return records.filter((r) => r.type === expectedType);
  }, [records, pageType]);

  const filteredRecords = useMemo(() => {
    if (!search) return pageRecords;
    const searchStr = search.toLowerCase();
    return pageRecords.filter(r => {
      const owner = (r.owner as string) || '';
      const question = r.question || '';
      const diagramName = r.diagramName || '';
      const changedDiagramName = r.changedDiagramName || '';
      const lunar = r.lunarInfo as LunarInfo | undefined;
      const fields = [owner, question, diagramName, changedDiagramName, lunar?.year, lunar?.month, lunar?.day]
        .filter(Boolean).join(' ').toLowerCase();
      switch (searchMode) {
        case 'exact': return fields.includes(searchStr);
        case 'prefix': return fields.startsWith(searchStr);
        case 'suffix': return fields.endsWith(searchStr);
        default: return fields.includes(searchStr);
      }
    });
  }, [records, search, searchMode]);

  const handleDelete = (id: string) => {
    setPendingDelete(id);
  };

  const confirmDelete = async () => {
    if (pendingDelete) {
      await deleteRecord(pendingDelete);
      setPendingDelete(null);
      toast('已删除卦例', 'success');
    }
  };

  // ESC 关闭弹窗
  useEffect(() => {
    if (!selectedRecord && !pendingDelete) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setSelectedRecord(null); setPendingDelete(null); }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [selectedRecord, pendingDelete]);

  const handleLoad = (record: HexagramRecord) => {
    loadRecord(record);
    setSelectedRecord(null);
    onLoad?.();
  };

  const handleExport = () => {
    const data = JSON.stringify({ data: records }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hexagram-records-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.data && Array.isArray(data.data)) {
          let imported = 0;
          for (const record of data.data as HexagramRecord[]) {
            // 校验必要字段
            if (!record.id || !record.type || !Array.isArray(record.symbols) || record.symbols.length !== 6) continue;
            if (record.type !== 'hexagram' && record.type !== 'plumagram') continue;
            const tableName = record.type === 'plumagram' ? 'plumagrams' : 'hexagrams';
            await new Promise<void>((resolve) => {
              hexagramDb.save(tableName, record, false, () => resolve());
            });
            imported++;
          }
          await loadRecords();
          toast(`成功导入 ${imported} 条卦例`, 'success');
        }
      } catch (e) {
        console.error('导入卦例失败:', e);
        toast('导入失败：文件格式错误', 'error');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="flex flex-col h-full bg-zw-bg-secondary rounded-lg p-4">
      {/* 搜索栏 */}
      <div className="flex gap-2 mb-3">
        <select
          value={searchMode}
          onChange={e => setSearchMode(e.target.value as typeof searchMode)}
          className="bg-zw-bg-primary border border-zw-border rounded px-2 py-1 text-xs text-zw-text-primary"
        >
          <option value="fuzzy">模糊</option>
          <option value="exact">精确</option>
          <option value="prefix">开头</option>
          <option value="suffix">结尾</option>
        </select>
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="搜索卦主/问题/卦名/四柱..."
          className="flex-1 bg-zw-bg-primary border border-zw-border rounded px-2 py-1 text-xs text-zw-text-primary"
        />
        <button onClick={handleExport} className="px-3 py-1 bg-zw-bg-primary border border-zw-border rounded text-xs text-zw-text-secondary hover:bg-zw-border">
          导出
        </button>
        <label className="px-3 py-1 bg-zw-bg-primary border border-zw-border rounded text-xs text-zw-text-secondary hover:bg-zw-border cursor-pointer">
          导入
          <input type="file" accept=".json" onChange={handleImport} className="hidden" />
        </label>
      </div>

      {/* 列表 */}
      <div className="flex-1 overflow-y-auto">
        {filteredRecords.length === 0 ? (
          <div className="text-center py-8 text-zw-text-tertiary text-sm">
            {records.length === 0 ? '暂无卦例记录' : '无匹配结果'}
          </div>
        ) : (
          <div className="space-y-1">
            {filteredRecords.map(record => (
              <div
                key={record.id}
                className="flex items-center gap-2 p-2 bg-zw-bg-primary rounded hover:bg-zw-border cursor-pointer"
                onClick={() => setSelectedRecord(record)}
              >
                <span className={`text-xs px-2 py-0.5 rounded ${record.type === 'plumagram' ? 'bg-zw-accent/20 text-zw-accent' : 'bg-zw-info/20 text-zw-info'}`}>
                  {record.type === 'plumagram' ? '梅花' : '六爻'}
                </span>
                <span className="text-xs text-zw-text-primary flex-1 truncate">
                  {record.diagramName || '未知卦'}
                </span>
                <span className="text-xs text-zw-text-tertiary truncate">
                  {(record.owner as string) || '匿名'}
                </span>
                <span className="text-xs text-zw-text-tertiary truncate">
                  {record.question || '无'}
                </span>
                <span className="text-xs text-zw-text-tertiary">
                  {new Date(record.createdAt).toLocaleDateString()}
                </span>
                <button
                  onClick={(e) => { e.stopPropagation(); handleDelete(record.id); }}
                  className="text-xs text-zw-danger hover:text-zw-danger/80 px-2"
                >
                  删除
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {hasMore && !search && (
        <div className="px-2 pb-2">
          <button
            onClick={handleLoadMore}
            className="w-full py-1.5 text-xs text-zw-text-secondary bg-zw-bg-primary rounded hover:bg-zw-border transition-colors"
          >
            加载更多
          </button>
        </div>
      )}

      {/* 详情弹窗 */}
      {selectedRecord && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setSelectedRecord(null)}>
          <div className="bg-zw-bg-secondary rounded-lg p-4 max-w-md w-full mx-4" onClick={e => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-zw-gold mb-2">卦例详情</h3>
            <div className="space-y-1 text-xs">
              <div>类型: {selectedRecord.type === 'plumagram' ? '梅花易数' : '六爻'}</div>
              <div>卦主: {(selectedRecord.owner as string) || '匿名'}</div>
              <div>占问: {selectedRecord.question || '无'}</div>
              <div>本卦: {selectedRecord.diagramName}</div>
              <div>变卦: {selectedRecord.changedDiagramName || '无'}</div>
              {(() => {
                const lunar = selectedRecord.lunarInfo as LunarInfo | undefined;
                return lunar ? <div>四柱: {lunar.year} {lunar.month} {lunar.day} {lunar.time}</div> : null;
              })()}
              <div>时间: {new Date(selectedRecord.createdAt).toLocaleString()}</div>
              {(() => {
                const remark = selectedRecord.remark as string | undefined;
                return remark ? <div>断语: {remark}</div> : null;
              })()}
            </div>
            <div className="flex gap-2 mt-3">
              <button
                onClick={() => handleLoad(selectedRecord)}
                className="flex-1 py-1 bg-zw-accent text-white rounded text-xs hover:bg-zw-accent/80"
              >
                加载此卦
              </button>
              <button
                onClick={() => setSelectedRecord(null)}
                className="flex-1 py-1 bg-zw-bg-primary border border-zw-border rounded text-xs text-zw-text-secondary"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 删除确认弹窗 */}
      {pendingDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setPendingDelete(null)}>
          <div className="bg-zw-bg-secondary rounded-lg p-4 max-w-xs w-full mx-4" onClick={e => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-zw-text-primary mb-2">确认删除</h3>
            <p className="text-xs text-zw-text-secondary mb-3">确认删除此卦例？此操作不可撤销。</p>
            <div className="flex gap-2">
              <button
                onClick={confirmDelete}
                className="flex-1 py-1 bg-zw-danger/80 text-zw-text-inverse rounded text-xs hover:bg-zw-danger"
              >
                删除
              </button>
              <button
                onClick={() => setPendingDelete(null)}
                className="flex-1 py-1 bg-zw-bg-primary border border-zw-border rounded text-xs text-zw-text-secondary"
              >
                取消
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
