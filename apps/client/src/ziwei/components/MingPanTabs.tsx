import { useState, useMemo } from 'react';
import { ZiweiAIChat } from './ZiweiAIChat';
import { StarDetailContent } from './StarDetailModal';
import { detectPatterns } from '@/ziwei/core/patterns';
import type { Pattern } from '@/ziwei/core/patterns';
import { STEMS, BRANCHES } from '@/ziwei/core/constants';
import type { Palace, Star, ZiweiChart } from '@/ziwei/core/types';
import { MessageSquareIcon, SparklesIcon, HomeIcon, StarIcon } from '@/shared/components/icons';
import { clsx } from 'clsx';

interface MingPanTabsProps {
  chart: ZiweiChart;
  selectedPalace: Palace | null;
  selectedStar: { star: Star; palace: Palace } | null;
}

const TABS = [
  { id: 'ai', label: '解读', icon: MessageSquareIcon },
  { id: 'patterns', label: '格局', icon: SparklesIcon },
  { id: 'palace', label: '宫位', icon: HomeIcon },
  { id: 'star', label: '星曜', icon: StarIcon },
];

const PATTERN_LEVEL: Record<Pattern['level'], { label: string; color: string; bg: string }> = {
  excellent: { label: '上格', color: 'text-zw-gold', bg: 'bg-zw-gold/10 border-zw-gold/30' },
  good: { label: '吉格', color: 'text-zw-success', bg: 'bg-zw-success/10 border-zw-success/30' },
  neutral: { label: '平格', color: 'text-zw-text-secondary', bg: 'bg-zw-bg-tertiary border-zw-border' },
  caution: { label: '凶格', color: 'text-zw-danger', bg: 'bg-zw-danger/10 border-zw-danger/30' },
};

export function MingPanTabs({ chart, selectedPalace, selectedStar }: MingPanTabsProps) {
  const [activeTab, setActiveTab] = useState('ai');

  return (
    <div className="h-full flex flex-col rounded-xl border border-zw-border bg-zw-bg-secondary overflow-hidden">
      <div className="flex border-b border-zw-border">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={clsx(
                'flex-1 flex items-center justify-center gap-1 py-2 text-xs transition-colors',
                activeTab === tab.id
                  ? 'text-zw-gold border-b-2 border-zw-gold bg-zw-bg-primary'
                  : 'text-zw-text-secondary hover:text-zw-text-primary hover:bg-zw-bg-tertiary',
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>
      <div className="flex-1 min-h-0 overflow-hidden">
        {/* 解读面板保持挂载（display 切换），避免切走标签时卸载 AI 组件中断流式解读 */}
        <div style={{ display: activeTab === 'ai' ? 'block' : 'none' }} className="h-full">
          <div className="h-full p-3">
            <ZiweiAIChat chart={chart} />
          </div>
        </div>
        {activeTab !== 'ai' && (
          <>
            {activeTab === 'patterns' && <PatternsPanel chart={chart} />}
            {activeTab === 'palace' && (
              <div className="h-full overflow-y-auto">
                {selectedPalace ? (
                  <PalaceDetailPanel palace={selectedPalace} chart={chart} />
                ) : (
                  <Placeholder text="点击左侧命盘宫位查看详情" />
                )}
              </div>
            )}
            {activeTab === 'star' && (
              <div className="h-full overflow-y-auto">
                {selectedStar ? (
                  <StarDetailContent star={selectedStar.star} palace={selectedStar.palace} chart={chart} />
                ) : (
                  <Placeholder text="点击左侧命盘星曜查看详情" />
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** 格局面板：调用 detectPatterns 识别命盘格局 */
function PatternsPanel({ chart }: { chart: ZiweiChart }) {
  const patterns = useMemo(() => detectPatterns(chart), [chart]);

  if (patterns.length === 0) {
    return <Placeholder text="此命盘未识别到明显格局" />;
  }

  // 按等级排序：上格 > 吉格 > 平格 > 凶格
  const order: Record<Pattern['level'], number> = { excellent: 0, good: 1, neutral: 2, caution: 3 };
  const sorted = [...patterns].sort((a, b) => order[a.level] - order[b.level]);

  return (
    <div className="h-full overflow-y-auto p-3 space-y-2">
      {sorted.map((p) => {
        const lv = PATTERN_LEVEL[p.level];
        return (
          <div key={p.name} className={`rounded-lg border ${lv.bg} p-2`}>
            <div className="flex items-center gap-2 mb-1">
              <span className={`text-sm font-bold ${lv.color}`}>{p.name}</span>
              <span className={`text-[0.625rem] px-1.5 py-0.5 rounded border ${lv.bg} ${lv.color}`}>{lv.label}</span>
            </div>
            <p className="text-[0.6875rem] text-zw-text-secondary leading-relaxed mb-1">{p.description}</p>
            {p.palaces.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-1">
                {p.palaces.map((pl) => (
                  <span key={pl} className="text-[0.5625rem] px-1 py-0.5 rounded bg-zw-bg-primary text-zw-text-tertiary border border-zw-border">{pl}</span>
                ))}
              </div>
            )}
            {p.conditions && (p.conditions.bonus?.length || p.conditions.breaking?.length) ? (
              <div className="mt-1.5 pt-1.5 border-t border-zw-border/50 space-y-0.5">
                {p.conditions.bonus?.map((b) => (
                  <div key={b} className="text-[0.5625rem] text-zw-success flex gap-1">
                    <span>+</span><span>{b}</span>
                  </div>
                ))}
                {p.conditions.breaking?.map((b) => (
                  <div key={b} className="text-[0.5625rem] text-zw-danger flex gap-1">
                    <span>!</span><span>{b}</span>
                  </div>
                ))}
              </div>
            ) : null}
            {p.source && (
              <p className="text-[0.5625rem] text-zw-text-tertiary italic mt-1.5">{p.source}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** 宫位详情面板 */
function PalaceDetailPanel({ palace, chart }: { palace: Palace; chart: ZiweiChart }) {
  const majorStars = palace.stars.filter(s => s.type === 'major');
  const luckyStars = palace.stars.filter(s => s.type === 'lucky');
  const shaStars = palace.stars.filter(s => s.type === 'sha');
  const miscStars = palace.stars.filter(s => s.type === 'minor' || s.type === 'misc');

  // 三方四正：本宫 + 对宫 + 三合两宫
  const sanFangBranches = [palace.branch, (palace.branch + 4) % 12, (palace.branch + 8) % 12];
  const duiGongBranch = (palace.branch + 6) % 12;
  const sanFangPalaces = [...sanFangBranches, duiGongBranch]
    .map(b => chart.palaces.find(p => p.branch === b))
    .filter((p): p is Palace => !!p);

  const ganzhi = `${STEMS[palace.stem]}${BRANCHES[palace.branch]}`;

  return (
    <div className="p-3 space-y-2.5 text-xs">
      {/* 宫位头部 */}
      <div className="flex items-center gap-2 flex-wrap">
        <h3 className="text-sm font-bold text-zw-gold">{palace.name}</h3>
        <span className="text-[0.625rem] text-zw-text-secondary font-mono">{ganzhi}</span>
        {palace.isMingGong && <Badge color="gold">命宫</Badge>}
        {palace.isShenGong && <Badge color="info">身宫</Badge>}
        {palace.daXianAge && (
          <span className="text-[0.625rem] text-zw-accent">{palace.daXianAge[0]}–{palace.daXianAge[1]}岁</span>
        )}
      </div>

      {/* 空宫借星 */}
      {palace.isEmpty && (
        <div className="rounded bg-zw-bg-tertiary/50 border border-zw-border p-2 text-[0.6875rem]">
          <span className="text-zw-text-tertiary">空宫</span>
          {palace.borrowedFromName && (
            <span className="text-zw-text-secondary"> · 借对宫「{palace.borrowedFromName}」</span>
          )}
          {palace.borrowedStars && palace.borrowedStars.length > 0 && (
            <div className="text-zw-gold mt-0.5">{palace.borrowedStars.join('·')}</div>
          )}
        </div>
      )}

      {/* 星曜列表 */}
      <StarGroup title="主星" stars={majorStars} highlight />
      <StarGroup title="吉星" stars={luckyStars} />
      <StarGroup title="煞星" stars={shaStars} danger />
      <StarGroup title="杂曜" stars={miscStars} />

      {/* 宫干自化 */}
      {palace.selfSihua && palace.selfSihua.length > 0 && (
        <div>
          <SectionTitle>宫干自化</SectionTitle>
          <div className="flex flex-wrap gap-1">
            {palace.selfSihua.map((sh, i) => (
              <span key={i} className="text-[0.5625rem] px-1 py-0.5 rounded bg-zw-accent/10 text-zw-accent border border-zw-accent/30">
                {sh.starName}·化{sh.siHua}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 三方四正 */}
      <div>
        <SectionTitle>三方四正</SectionTitle>
        <div className="grid grid-cols-2 gap-1">
          {sanFangPalaces.map(p => (
            <div key={p.branch} className="rounded bg-zw-bg-tertiary/40 border border-zw-border p-1.5">
              <div className="flex items-center gap-1 mb-0.5">
                <span className="text-[0.6875rem] font-medium text-zw-text-primary">{p.name}</span>
                {p.branch === palace.branch && <span className="text-[0.5625rem] text-zw-gold">本宫</span>}
                {p.branch === duiGongBranch && <span className="text-[0.5625rem] text-zw-info">对宫</span>}
              </div>
              <div className="text-[0.5625rem] text-zw-text-tertiary font-mono">{STEMS[p.stem]}{BRANCHES[p.branch]}</div>
              <div className="text-[0.5625rem] text-zw-gold">
                {p.stars.filter(s => s.type === 'major').map(s => s.name).join('·') || '空宫'}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StarGroup({ title, stars, highlight, danger }: { title: string; stars: Star[]; highlight?: boolean; danger?: boolean }) {
  if (stars.length === 0) return null;
  return (
    <div>
      <SectionTitle>{title}</SectionTitle>
      <div className="flex flex-wrap gap-1">
        {stars.map(s => (
          <span
            key={s.name}
            className={clsx(
              'text-[0.6875rem] px-1.5 py-0.5 rounded border',
              danger ? 'bg-zw-danger/10 text-zw-danger border-zw-danger/30'
                : highlight ? 'bg-zw-gold/10 text-zw-gold border-zw-gold/30'
                : 'bg-zw-bg-tertiary text-zw-text-secondary border-zw-border',
            )}
          >
            {s.name}
            {s.brightnessLabel && <span className="ml-0.5 opacity-70 text-[0.5625rem]">{s.brightnessLabel}</span>}
            {s.siHua && <span className="ml-0.5 text-zw-accent">化{s.siHua}</span>}
          </span>
        ))}
      </div>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <div className="text-[0.625rem] font-semibold text-zw-gold mb-1 border-b border-zw-border/50 pb-0.5">{children}</div>;
}

function Badge({ children, color }: { children: React.ReactNode; color: 'gold' | 'info' }) {
  const cls = color === 'gold' ? 'text-zw-gold border-zw-gold/40' : 'text-zw-info border-zw-info/40';
  return <span className={`text-[0.5625rem] px-1 py-0.5 rounded border ${cls}`}>{children}</span>;
}

function Placeholder({ text }: { text: string }) {
  return <div className="h-full flex items-center justify-center text-xs text-zw-text-tertiary p-4 text-center">{text}</div>;
}
