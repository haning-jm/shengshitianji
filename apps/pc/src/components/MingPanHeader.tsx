import { useState, useEffect, useRef } from 'react';
import {
  Share2Icon,
  StarIcon,
  DownloadIcon,
  UploadIcon,
  HistoryIcon,
  RefreshIcon,
  LockIcon,
  UnlockIcon,
  SettingsIcon,
} from './layout/icons';
import type { ZiweiChart } from '../core/ziwei/types';
import { BRANCHES } from '../core/ziwei/constants';
import { useFavoriteStore } from '@/store/favoriteStore';
import { useChartStore } from '@/store/chartStore';
import { birthInfoKey, formatTraditionalLunarDate } from '@/core/ziwei/share';
import { Lunar } from 'lunar-javascript';
import { toast } from '@/components/ui/toast';
import { invoke } from '@tauri-apps/api/core';
import { useNavigate } from 'react-router-dom';
import type { School } from '@/core/ziwei/school-config';

/** 比较收藏项的birthInfo与当前命盘的birthInfo是否匹配（兼容旧版含calendarType的key） */
function matchesFav(favBirthInfo: string, info: { year: number; month: number; day: number; hour: number; gender: string }): boolean {
  // 优先字符串完全匹配（新版数据）
  if (favBirthInfo === birthInfoKey(info)) return true;
  // 兼容旧版：解析JSON后比较5个核心字段
  try {
    const parsed = JSON.parse(favBirthInfo);
    return parsed.year === info.year
      && parsed.month === info.month
      && parsed.day === info.day
      && parsed.hour === info.hour
      && parsed.gender === info.gender;
  } catch {
    return false;
  }
}

interface MingPanHeaderProps {
  chart?: ZiweiChart;
  onShare?: () => void;
  locked?: boolean;
  onLockToggle?: () => void;
}

const SCHOOL_OPTIONS: { value: School; label: string }[] = [
  { value: 'nihaixia', label: '倪海厦' },
  { value: 'zhongzhou', label: '中州派' },
  { value: 'feixing', label: '飞星派' },
];

export function MingPanHeader({ chart: chartProp, onShare, locked = false, onLockToggle }: MingPanHeaderProps) {
  const chartFromStore = useChartStore((s) => s.chart);
  const chart = chartProp ?? chartFromStore;
  if (!chart) return null;
  const info = chart.birthInfo;
  const genderText = info.gender === 'male' ? '男' : '女';
  const hourBranch = BRANCHES[info.hour] ?? '';
  const { favorites, addFavorite, removeFavorite, loadFavorites } = useFavoriteStore();
  const {
    exportChartToJson,
    importChartFromJson,
    clearCurrentChart,
    history,
    loadChart,
    removeHistory,
    school,
    setSchool,
  } = useChartStore();
  const navigate = useNavigate();
  const [isFav, setIsFav] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // P3-9修复：仅在收藏列表为空时加载，避免与 QiPanPage 重复调用
  useEffect(() => {
    if (favorites.length === 0) {
      loadFavorites();
    }
  }, [loadFavorites, favorites.length]);

  useEffect(() => {
    setIsFav(favorites.some((f) => matchesFav(f.birthInfo, info)));
  }, [favorites, info]);

  // P2-4修复：捕获 addFavorite/removeFavorite 异常，避免未处理的 Promise 拒绝
  const handleFavorite = async () => {
    try {
      if (isFav) {
        const fav = favorites.find((f) => matchesFav(f.birthInfo, info));
        if (fav) await removeFavorite(fav.id);
      } else {
        await addFavorite(chart);
      }
    } catch (err) {
      console.error('收藏操作失败', err);
      toast('收藏操作失败：' + (err instanceof Error ? err.message : String(err)), 'error');
    }
  };

  const handleExport = async () => {
    const json = exportChartToJson();
    if (!json) {
      console.error('导出失败：exportChartToJson 返回空');
      toast('导出失败：无命盘数据', 'error');
      return;
    }
    const name = info.name || '未命名';
    const dateStr = `${info.year}${String(info.month).padStart(2, '0')}${String(info.day).padStart(2, '0')}`;
    const defaultName = `紫微命盘_${name}_${dateStr}.json`;
    try {
      if (window.__TAURI_INTERNALS__) {
        // Tauri 环境：调用原生保存对话框写文件
        const saved = await invoke<string | null>('save_chart_file', { content: json, defaultName });
        if (saved) toast('已导出到：' + saved, 'success');
      } else {
        // 浏览器降级：Blob + <a download>
        const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = defaultName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        toast('已导出', 'success');
      }
    } catch (err) {
      console.error('导出失败', err);
      toast('导出失败：' + (err instanceof Error ? err.message : String(err)), 'error');
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    // importChartFromJson 为 async（异步规范化），用 async 回调 await
    reader.onload = async () => {
      const text = String(reader.result || '');
      try {
        const item = await importChartFromJson(text);
        if (item) {
          toast(`导入成功：${item.birthInfo.name || '未命名命盘'}`, 'success');
        }
      } catch (err) {
        // importChartFromJson 抛出具体错误（如"缺少命盘数据"）
        toast('导入失败：' + (err instanceof Error ? err.message : '文件格式无效'), 'error');
      }
    };
    reader.onerror = () => toast('读取文件失败', 'error');
    reader.readAsText(file, 'utf-8');
    // 重置 input 以便重复选择同一文件
    e.target.value = '';
  };

  // 重新起盘：清空当前命盘并回到起盘页重新输入
  const handleReset = () => {
    clearCurrentChart();
    navigate('/');
  };

  const dateText = info.calendarType === 'lunar' && info.lunarDate
    ? `农历 ${info.lunarDate.year}年 ${formatTraditionalLunarDate(info.lunarDate.month, info.lunarDate.day)}（公历 ${info.year}-${info.month}-${info.day}）`
    : `农历 ${chart.displayLunarInfo.lunarYear}年 ${formatTraditionalLunarDate(chart.displayLunarInfo.lunarMonth, chart.displayLunarInfo.lunarDay)}（公历 ${info.year}-${info.month}-${info.day}）`;

  // 虚岁和属相按农历正月初一计算（与民间日历一致），排盘仍用立春换年
  const ZODIAC = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];
  const displayLunar = chart.displayLunarInfo;
  const currentLunarYear = Lunar.fromDate(new Date()).getYear();
  const virtualAge = currentLunarYear - displayLunar.lunarYear + 1;
  const zodiac = ZODIAC[displayLunar.yearBranch] ?? '';

  const btnClass =
    'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-zw-border bg-zw-bg-primary text-zw-text-secondary hover:text-zw-accent hover:border-zw-accent/40 transition-colors disabled:opacity-50';

  // ESC 关闭弹窗
  useEffect(() => {
    if (!showHistory && !showSettings) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setShowHistory(false); setShowSettings(false); }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [showHistory, showSettings]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-zw-border bg-zw-bg-secondary/50">
        <div className="flex items-center gap-4">
          <h1 className="text-lg font-bold text-zw-text-primary">
            {info.name || '未命名命盘'}
          </h1>
          <span className="text-xs text-zw-text-secondary">
            {dateText} {hourBranch}时 · {genderText}
          </span>
          <span className="px-2 py-0.5 rounded-full text-xs border border-zw-gold/40 bg-zw-gold/10 text-zw-gold">
            {chart.wuxingJuName}
          </span>
          <span className="px-2 py-0.5 rounded-full text-xs border border-zw-border bg-zw-bg-tertiary text-zw-text-secondary">
            虚岁 {virtualAge}岁 · 属{zodiac}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* 与六爻对齐的工具栏 */}
          <button
            onClick={() => setShowHistory(true)}
            disabled={locked}
            className={btnClass}
          >
            <HistoryIcon className="w-3.5 h-3.5" />
            历史
          </button>
          <button
            onClick={handleFavorite}
            disabled={locked}
            title={isFav ? '取消收藏' : '收藏命盘'}
            className={[
              'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors',
              isFav
                ? 'border-zw-gold/60 bg-zw-gold/20 text-zw-gold'
                : 'border-zw-border bg-zw-bg-primary text-zw-text-secondary hover:text-zw-gold hover:border-zw-gold/40',
            ].join(' ')}
          >
            <StarIcon className="w-3.5 h-3.5" />
            {isFav ? '已收藏' : '收藏'}
          </button>
          <button
            onClick={handleReset}
            disabled={locked}
            className={btnClass}
          >
            <RefreshIcon className="w-3.5 h-3.5" />
            重起
          </button>
          <button
            onClick={onLockToggle}
            aria-label={locked ? '解锁命盘' : '锁定命盘'}
            className={[
              btnClass,
              locked ? 'border-zw-gold/60 text-zw-gold bg-zw-gold/10' : '',
            ].join(' ')}
          >
            {locked ? <LockIcon className="w-3.5 h-3.5" /> : <UnlockIcon className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={() => setShowSettings(true)}
            aria-label="命盘设置"
            className={[
              btnClass,
              showSettings ? 'border-zw-accent/60 text-zw-accent bg-zw-accent/10' : '',
            ].join(' ')}
          >
            <SettingsIcon className="w-3.5 h-3.5" />
          </button>

          <div className="w-px h-5 bg-zw-border mx-1" />

          {/* 原有导出/导入/分享 */}
          <button
            onClick={handleExport}
            title="导出命盘为 JSON 文件"
            className={btnClass}
          >
            <DownloadIcon className="w-3.5 h-3.5" />
            导出
          </button>
          <button
            onClick={handleImportClick}
            title="从 JSON 文件导入命盘"
            className={btnClass}
          >
            <UploadIcon className="w-3.5 h-3.5" />
            导入
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          {onShare && (
            <button
              onClick={onShare}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-zw-gold/40 bg-zw-gold/10 text-zw-gold hover:bg-zw-gold/20 transition-colors"
            >
              <Share2Icon className="w-3.5 h-3.5" />
              分享
            </button>
          )}
        </div>
      </div>

      {/* 历史命盘弹窗 */}
      {showHistory && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setShowHistory(false)}
        >
          <div
            className="bg-zw-bg-secondary border border-zw-border rounded-xl w-full max-w-2xl max-h-[80vh] flex flex-col p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-zw-text-primary">历史命盘</h3>
              <button
                onClick={() => setShowHistory(false)}
                className="text-zw-text-tertiary hover:text-zw-text-primary text-lg leading-none"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-auto space-y-2 min-h-0">
              {history.length === 0 && (
                <div className="text-sm text-zw-text-secondary text-center py-8">暂无历史记录</div>
              )}
              {history.map((item) => {
                const b = item.birthInfo;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 border border-zw-border rounded-lg bg-zw-bg-primary"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-zw-text-primary truncate">
                        {b.name || '未命名命盘'}
                      </div>
                      <div className="text-xs text-zw-text-secondary mt-0.5">
                        {b.year}-{String(b.month).padStart(2, '0')}-{String(b.day).padStart(2, '0')} {BRANCHES[b.hour] ?? ''}时 · {b.gender === 'male' ? '男' : '女'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => { loadChart(item); setShowHistory(false); }}
                        className="px-2 py-1 rounded text-xs border border-zw-border text-zw-text-secondary hover:border-zw-accent hover:text-zw-accent transition-colors"
                      >
                        加载
                      </button>
                      <button
                        onClick={() => removeHistory(item.id)}
                        className="px-2 py-1 rounded text-xs border border-zw-border text-zw-danger hover:border-zw-danger transition-colors"
                      >
                        删除
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 设置弹窗 */}
      {showSettings && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setShowSettings(false)}
        >
          <div
            className="bg-zw-bg-secondary border border-zw-border rounded-xl w-full max-w-md p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-zw-text-primary">命盘设置</h3>
              <button
                onClick={() => setShowSettings(false)}
                className="text-zw-text-tertiary hover:text-zw-text-primary text-lg leading-none"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-zw-text-secondary mb-1.5">排盘流派</label>
                <select
                  value={school}
                  onChange={(e) => setSchool(e.target.value as School)}
                  className="w-full px-3 py-2 rounded-lg border border-zw-border bg-zw-bg-primary text-zw-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-zw-accent"
                >
                  {SCHOOL_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
