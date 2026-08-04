import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '@/shared/constants/routes';
import { useChartStore } from '@/ziwei/store/chartStore';
import { useHexagramStore } from '@/shared/store/hexagramStore';
import type { BirthInfo } from '@/shared/types/birth-info';
import {
  loadLocalRecords,
  saveLocalRecords,
  HEHUN_RECORDS_KEY,
  JIAQU_RECORDS_KEY,
} from '@/shared/components/jiaqu-hehun/shared';
import type { ArchiveRecord } from '@/shared/components/jiaqu-hehun/shared';

const BAZI_HISTORY_KEY = 'ziwei-bazi-history-v1';

/** 与 BaZiPage 内 BaziHistoryItem 结构一致（chart 在此仅透传，无需使用） */
interface BaziHistoryItem {
  id: string;
  birthInfo: BirthInfo;
  chart: unknown;
  createdAt: number;
}

interface DisplayItem {
  id: string;
  title: string;
  summary: string;
  time: string;
}

interface Group {
  title: string;
  items: DisplayItem[];
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
}

function loadBaziHistory(): BaziHistoryItem[] {
  try {
    const raw = localStorage.getItem(BAZI_HISTORY_KEY);
    return raw ? (JSON.parse(raw) as BaziHistoryItem[]) : [];
  } catch {
    return [];
  }
}

function saveBaziHistory(items: BaziHistoryItem[]) {
  try {
    localStorage.setItem(BAZI_HISTORY_KEY, JSON.stringify(items.slice(0, 50)));
  } catch {
    // ignore
  }
}

function formatTimestamp(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** ISO 字符串 "2026-08-01T04:18:19.123Z" → "2026-08-01 04:18" */
function formatIsoTime(iso: string): string {
  return iso.slice(0, 16).replace('T', ' ');
}

function prettyJson(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}

/** 从合婚/择日存档的 input JSON 中提取一行可读摘要 */
function archiveInputSummary(record: ArchiveRecord): string {
  try {
    const parsed = JSON.parse(record.input) as Record<string, unknown>;
    const a = (parsed.male ?? parsed.groom) as Record<string, unknown> | undefined;
    const b = (parsed.female ?? parsed.bride) as Record<string, unknown> | undefined;
    if (a || b) {
      const fmt = (p: Record<string, unknown>) =>
        `${String(p.name || '未命名')}（${p.year ?? '?'}年${p.month ?? '?'}月${p.day ?? '?'}日）`;
      const parts: string[] = [];
      if (a) parts.push(fmt(a));
      if (b) parts.push(fmt(b));
      return parts.join(' × ');
    }
  } catch {
    // 非 JSON 时退回原文摘要
  }
  const raw = record.input.trim();
  return raw.length > 40 ? `${raw.slice(0, 40)}…` : raw;
}

function toDisplayItem(record: ArchiveRecord): DisplayItem {
  const summary = archiveInputSummary(record);
  return {
    id: record.id,
    title: record.name?.trim() || (summary.length > 24 ? `${summary.slice(0, 24)}…` : summary),
    summary,
    time: formatIsoTime(record.created_at),
  };
}

function hexagramSummary(r: {
  diagramName?: string;
  changedDiagramName?: string;
  type: 'hexagram' | 'plumagram';
}): string {
  const parts = [r.diagramName, r.changedDiagramName ? `之${r.changedDiagramName}` : ''].filter(Boolean);
  return parts.join(' ') || (r.type === 'hexagram' ? '六爻卦' : '梅花卦');
}

function GroupCard({ title, items, onOpen, onDelete }: Group) {
  if (items.length === 0) return null;
  return (
    <section className="rounded-xl border border-zw-border bg-zw-bg-secondary overflow-hidden">
      <header className="flex items-center justify-between px-3 py-2 border-b border-zw-border">
        <h2 className="text-sm font-semibold text-zw-gold">{title}</h2>
        <span className="text-[0.625rem] text-zw-text-tertiary">{items.length} 条</span>
      </header>
      <ul>
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-2 px-3 py-2.5 border-t border-zw-border first:border-t-0">
            <button onClick={() => onOpen(item.id)} className="flex-1 text-left min-w-0">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-medium text-zw-text-primary truncate">{item.title}</span>
                <span className="shrink-0 text-[0.625rem] text-zw-text-tertiary">{item.time}</span>
              </div>
              <div className="text-[0.625rem] text-zw-text-secondary truncate mt-0.5">{item.summary}</div>
            </button>
            <button
              onClick={() => onDelete(item.id)}
              className="shrink-0 p-1.5 rounded-md text-zw-text-tertiary hover:text-[var(--zw-red-trad)] hover:bg-zw-bg-tertiary/50 transition-colors"
              title="删除"
              aria-label="删除"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function DetailBlock({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <div className="text-[0.625rem] text-zw-text-tertiary mb-1">{label}</div>
      <pre className="text-xs text-zw-text-secondary whitespace-pre-wrap break-words leading-relaxed max-h-56 overflow-y-auto rounded-md bg-zw-bg-primary border border-zw-border p-2">
        {prettyJson(text)}
      </pre>
    </div>
  );
}

export function MinePage() {
  const navigate = useNavigate();
  const ziweiHistory = useChartStore((s) => s.history);
  const hexagramRecords = useHexagramStore((s) => s.records);
  const [baziHistory, setBaziHistory] = useState<BaziHistoryItem[]>(() => loadBaziHistory());
  const [hehunRecords, setHehunRecords] = useState<ArchiveRecord[]>(() => loadLocalRecords(HEHUN_RECORDS_KEY));
  const [jiaquRecords, setJiaquRecords] = useState<ArchiveRecord[]>(() => loadLocalRecords(JIAQU_RECORDS_KEY));
  const [detail, setDetail] = useState<ArchiveRecord | null>(null);

  // 六爻/梅花卦例存于 IndexedDB，挂载时触发加载
  useEffect(() => {
    useHexagramStore.getState().loadRecords();
  }, []);

  const handleOpenZiwei = (id: string) => {
    const item = ziweiHistory.find((h) => h.id === id);
    if (item) {
      useChartStore.getState().loadChart(item);
      navigate(ROUTES.mingPan);
    }
  };

  const handleOpenBazi = (id: string) => {
    navigate(ROUTES.bazi, { state: { historyId: id } });
  };

  const handleOpenHexagram = (id: string) => {
    const record = hexagramRecords.find((r) => r.id === id);
    if (record) {
      useHexagramStore.getState().loadRecord(record);
      navigate(record.type === 'plumagram' ? ROUTES.meihua : ROUTES.liuyao);
    }
  };

  const handleOpenArchive = (id: string, source: ArchiveRecord[]) => {
    const record = source.find((r) => r.id === id);
    if (record) setDetail(record);
  };

  const handleDeleteZiwei = (id: string) => {
    useChartStore.getState().removeHistory(id);
  };

  const handleDeleteBazi = (id: string) => {
    const next = baziHistory.filter((h) => h.id !== id);
    setBaziHistory(next);
    saveBaziHistory(next);
  };

  const handleDeleteHexagram = (id: string) => {
    useHexagramStore.getState().deleteRecord(id);
  };

  const handleDeleteHehun = (id: string) => {
    const next = hehunRecords.filter((r) => r.id !== id);
    setHehunRecords(next);
    saveLocalRecords(HEHUN_RECORDS_KEY, next);
  };

  const handleDeleteJiaqu = (id: string) => {
    const next = jiaquRecords.filter((r) => r.id !== id);
    setJiaquRecords(next);
    saveLocalRecords(JIAQU_RECORDS_KEY, next);
  };

  const groups: Group[] = [
    {
      title: '紫微命盘',
      items: ziweiHistory.map((h) => ({
        id: h.id,
        title: h.birthInfo.name || '未命名',
        summary: `${h.birthInfo.gender === 'male' ? '男' : '女'} · ${h.birthInfo.year}年${h.birthInfo.month}月${h.birthInfo.day}日`,
        time: formatTimestamp(h.createdAt),
      })),
      onOpen: handleOpenZiwei,
      onDelete: handleDeleteZiwei,
    },
    {
      title: '八字命理',
      items: baziHistory.map((h) => ({
        id: h.id,
        title: h.birthInfo.name || '未命名',
        summary: `${h.birthInfo.gender === 'male' ? '男' : '女'} · ${h.birthInfo.year}-${h.birthInfo.month}-${h.birthInfo.day}`,
        time: formatTimestamp(h.createdAt),
      })),
      onOpen: handleOpenBazi,
      onDelete: handleDeleteBazi,
    },
    {
      title: '六爻卦例',
      items: hexagramRecords
        .filter((r) => r.type === 'hexagram')
        .map((r) => ({
          id: r.id,
          title: r.question?.trim() || '未命名卦例',
          summary: hexagramSummary(r),
          time: formatTimestamp(r.createdAt),
        })),
      onOpen: handleOpenHexagram,
      onDelete: handleDeleteHexagram,
    },
    {
      title: '梅花卦例',
      items: hexagramRecords
        .filter((r) => r.type === 'plumagram')
        .map((r) => ({
          id: r.id,
          title: r.question?.trim() || '未命名卦例',
          summary: hexagramSummary(r),
          time: formatTimestamp(r.createdAt),
        })),
      onOpen: handleOpenHexagram,
      onDelete: handleDeleteHexagram,
    },
    {
      title: '八字合婚',
      items: hehunRecords.map((r) => toDisplayItem(r)),
      onOpen: (id) => handleOpenArchive(id, hehunRecords),
      onDelete: handleDeleteHehun,
    },
    {
      title: '嫁娶择日',
      items: jiaquRecords.map((r) => toDisplayItem(r)),
      onOpen: (id) => handleOpenArchive(id, jiaquRecords),
      onDelete: handleDeleteJiaqu,
    },
  ];

  const total = groups.reduce((sum, g) => sum + g.items.length, 0);

  return (
    <div className="min-h-full px-4 py-6">
      <h1 className="text-2xl font-bold text-zw-gold mb-5">我的</h1>

      {total === 0 ? (
        <div className="text-center text-sm text-zw-text-tertiary py-16">暂无历史记录</div>
      ) : (
        <div className="space-y-4">
          {groups.map((g) => (
            <GroupCard key={g.title} {...g} />
          ))}
        </div>
      )}

      {detail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zw-bg-overlay"
          onClick={() => setDetail(null)}
        >
          <div
            className="w-full max-w-md max-h-[80vh] overflow-y-auto rounded-xl border border-zw-border bg-zw-bg-secondary p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-zw-gold truncate">{detail.name?.trim() || '历史记录'}</h3>
              <button
                onClick={() => setDetail(null)}
                className="shrink-0 p-1 rounded text-zw-text-tertiary hover:text-zw-text-primary transition-colors"
                aria-label="关闭"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="text-[0.625rem] text-zw-text-tertiary">{formatIsoTime(detail.created_at)}</div>
            <DetailBlock label="输入" text={detail.input} />
            <DetailBlock label="结果" text={detail.result} />
            {detail.note && <DetailBlock label="备注" text={detail.note} />}
          </div>
        </div>
      )}
    </div>
  );
}
