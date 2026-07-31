import type { Palace, ZiweiChart } from '../core/ziwei/types';
import { STEMS, BRANCHES } from '../core/ziwei/constants';
import type { PalaceName } from '../core/classics/structured/types';
import { getLunByPalace, getJueByPalace } from '../core/classics/structured';
import { matchSentences } from '../core/classics/structured/matcher';
import { ClassicTextCard } from './classics/ClassicTextCard';
import { MatchedSentences } from './classics/MatchedSentences';
import { RiskDisclaimer } from './classics/RiskDisclaimer';

interface PalaceDetailProps {
  palace: Palace | null;
  chart?: ZiweiChart;
  /** 运限四化叠加数据（starName → siHua），与 PalaceCell 的 overlayStarSiHua 一致 */
  overlayStarSiHua?: Record<string, string>;
}

export function PalaceDetail({ palace, chart, overlayStarSiHua }: PalaceDetailProps) {
  if (!palace) {
    return <p className="text-sm text-zw-text-tertiary">点击左侧宫格查看详情。</p>;
  }

  const mainStars = palace.stars.filter((s) => s.type === 'major');
  const minorStars = palace.stars.filter((s) => s.type === 'minor' || s.type === 'misc');
  const luckyStars = palace.stars.filter((s) => s.type === 'lucky');
  const shaStars = palace.stars.filter((s) => s.type === 'sha');

  const palaceName = palace.name as PalaceName;
  const lun = getLunByPalace(palaceName);
  const jue = getJueByPalace(palaceName);
  const matched = chart ? matchSentences(chart, palace) : [];

  // P2-6修复：显示运限四化叠加信息
  const overlayEntries = overlayStarSiHua
    ? Object.entries(overlayStarSiHua).filter(([starName]) =>
        palace.stars.some((s) => s.name === starName),
      )
    : [];
  const hasOverlay = overlayEntries.length > 0;

  // 三方四正：对宫 + 两个三合宫
  const sanFangBranches = chart
    ? [
        { label: '对宫', branch: (palace.branch + 6) % 12, strength: '70%' },
        { label: '三合', branch: (palace.branch + 4) % 12, strength: '50%' },
        { label: '三合', branch: (palace.branch + 8) % 12, strength: '50%' },
      ].map(({ label, branch, strength }) => ({
        label,
        strength,
        palace: chart.palaces.find((p) => p.branch === branch),
      }))
    : [];

  return (
    <div className="space-y-4 text-sm">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-zw-text-primary">{palace.name}</h3>
        <span className="text-xs text-zw-text-secondary">{BRANCHES[palace.branch]}宫</span>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="p-2 rounded-md border border-zw-border bg-zw-bg-secondary">
          <span className="text-zw-text-tertiary">宫干：</span>{STEMS[palace.stem]}
        </div>
        <div className="p-2 rounded-md border border-zw-border bg-zw-bg-secondary">
          <span className="text-zw-text-tertiary">地支：</span>{BRANCHES[palace.branch]}
        </div>
      </div>

      {palace.isEmpty && (
        <div className="p-2 rounded-md border border-dashed border-zw-gold/40 bg-zw-gold/5 text-xs text-zw-text-secondary">
          空宫，借自{palace.borrowedFromName ?? '对宫'}
        </div>
      )}

      <StarGroup title="主星" stars={mainStars} />
      <StarGroup title="辅星" stars={minorStars} />
      <StarGroup title="吉星" stars={luckyStars} />
      <StarGroup title="煞星" stars={shaStars} />

      {hasOverlay && (
        <div>
          <h4 className="text-xs font-semibold text-zw-gold mb-1">运限四化叠加</h4>
          <div className="flex flex-wrap gap-1.5">
            {overlayEntries.map(([starName, siHua]) => (
              <span key={starName} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs border border-zw-gold/40 bg-zw-gold/10">
                {starName}<span className="text-[9px] text-zw-gold">化{siHua}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {chart && sanFangBranches.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold text-zw-gold mb-1">三方四正</h4>
          <div className="space-y-1.5">
            {sanFangBranches.map(({ label, strength, palace: sfPalace }, i) => (
              <div key={i} className="p-2 rounded-md border border-zw-border bg-zw-bg-secondary text-xs">
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-zw-text-secondary">{label} · {sfPalace?.name ?? '—'}</span>
                  <span className="text-zw-text-tertiary">{strength}</span>
                </div>
                <div className="text-zw-text-tertiary">
                  {sfPalace?.stars.filter((s) => s.type === 'major').map((s) => s.name).join('、') || '无主星'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="border-t border-zw-border pt-3 space-y-3">
        <h4 className="text-xs font-semibold text-zw-gold">古籍原典</h4>
        <ClassicTextCard title="论" classic={lun} highlights={matched} />
        <MatchedSentences sentences={matched} />
        <ClassicTextCard title="诀" classic={jue} highlights={matched} />
        <RiskDisclaimer />
      </div>
    </div>
  );
}

function StarGroup({ title, stars }: { title: string; stars: { name: string; brightness?: string; siHua?: string }[] }) {
  if (stars.length === 0) return null;
  return (
    <div>
      <h4 className="text-xs font-semibold text-zw-gold mb-1">{title}</h4>
      <div className="flex flex-wrap gap-1.5">
        {stars.map((star) => (
          <span
            key={star.name}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs border border-zw-border bg-zw-bg-secondary"
          >
            {star.name}
            {star.brightness && (
              <span className="text-[9px] text-zw-text-tertiary">
                {star.brightness === 'miao' || star.brightness === 'wang' ? '庙旺' : star.brightness === 'buli' || star.brightness === 'xian' ? '落陷' : '平稳'}
              </span>
            )}
            {star.siHua && <span className="text-[9px] text-zw-gold">化{star.siHua}</span>}
          </span>
        ))}
      </div>
    </div>
  );
}
