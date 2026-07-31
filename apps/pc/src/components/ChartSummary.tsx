import { useMemo } from 'react';
import { motion } from 'framer-motion';
import type { ZiweiChart } from '@/core/ziwei/types';
import { BRANCHES, STEMS } from '@/core/ziwei/constants';
import { detectPatterns, getMingGongSummary } from '@/core/ziwei/patterns';
import { formatTraditionalLunarDate } from '@/core/ziwei/share';

interface ChartSummaryProps {
  chart: ZiweiChart;
}

const PatternLevelStyle = {
  excellent: { dot: 'bg-zw-gold', label: 'text-zw-gold', badge: 'text-zw-gold bg-zw-gold/10 border-zw-gold/25' },
  good: { dot: 'bg-zw-info', label: 'text-zw-info', badge: 'text-zw-info bg-zw-info/10 border-zw-info/25' },
  neutral: { dot: 'bg-zw-text-tertiary', label: 'text-zw-text-tertiary', badge: 'text-zw-text-tertiary bg-zw-bg-tertiary border-zw-border' },
  caution: { dot: 'bg-zw-danger', label: 'text-zw-danger', badge: 'text-zw-danger bg-zw-danger/10 border-zw-danger/25' },
};

export default function ChartSummary({ chart }: ChartSummaryProps) {
  const patterns = useMemo(() => detectPatterns(chart), [chart]);
  const { stars: mingStars, keywords, nature } = getMingGongSummary(chart);
  const currentDx = chart.daXians[chart.currentDaXianIndex];

  const info = chart.birthInfo;
  const dateText = info.calendarType === 'lunar' && info.lunarDate
    ? `农历 ${info.lunarDate.year}年 ${formatTraditionalLunarDate(info.lunarDate.month, info.lunarDate.day)}（公历 ${info.year}-${info.month}-${info.day}）`
    : `农历 ${chart.displayLunarInfo.lunarYear}年 ${formatTraditionalLunarDate(chart.displayLunarInfo.lunarMonth, chart.displayLunarInfo.lunarDay)}（公历 ${info.year}-${info.month}-${info.day}）`;

  const siHuaSummary: { name: string; siHua: string; palaceName: string }[] = [];
  for (const palace of chart.palaces) {
    for (const star of palace.stars) {
      if (star.siHua) {
        siHuaSummary.push({ name: star.name, siHua: star.siHua, palaceName: palace.name });
      }
    }
  }
  const siHuaOrder = ['禄', '权', '科', '忌'];
  siHuaSummary.sort((a, b) => siHuaOrder.indexOf(a.siHua) - siHuaOrder.indexOf(b.siHua));

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.3, duration: 0.5 }}
      className="space-y-4"
    >
      {/* ── 命格总览 ── */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35, duration: 0.55, ease: [0.25, 0.1, 0.25, 1] }}
      >
      <div className="card-glass rounded-xl p-5">
        <div className="text-[10px] tracking-widest mb-4 flex items-center gap-2" style={{ color: 'var(--zw-text-tertiary)' }}>
          <span style={{ color: 'var(--zw-gold)', opacity: 0.6 }}>✦</span>
          命格总览
        </div>

        <div className="flex flex-wrap items-start gap-4">
          <div>
            <div className="text-[9px] mb-1.5" style={{ color: 'var(--zw-text-tertiary)', opacity: 0.85 }}>命宫主星</div>
            <div className="flex items-center gap-1">
              {mingStars.length > 0 ? (
                mingStars.map(s => (
                  <span key={s} className="font-bold text-lg" style={{ color: 'var(--zw-gold)' }}>{s}</span>
                ))
              ) : (
                <span className="text-sm" style={{ color: 'var(--zw-text-tertiary)' }}>空宫</span>
              )}
            </div>
            {nature && (
              <div className="text-[10px] mt-1" style={{ color: 'var(--zw-gold)', opacity: 0.5 }}>{nature}</div>
            )}
          </div>

          {keywords.length > 0 && (
            <div>
              <div className="text-[9px] mb-1.5" style={{ color: 'var(--zw-text-tertiary)', opacity: 0.85 }}>性格特质</div>
              <div className="flex flex-wrap gap-1.5">
                {keywords.map(k => (
                  <span key={k} className="text-[10px] px-2 py-0.5 rounded-full"
                    style={{
                      color: 'var(--zw-gold)',
                      background: 'var(--zw-gold-soft)',
                      border: '1px solid var(--zw-gold-divider)',
                    }}>
                    {k}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="ml-auto text-right">
            <div className="text-[9px] mb-1" style={{ color: 'var(--zw-text-tertiary)', opacity: 0.85 }}>五行局 · 当前大限</div>
            <div className="text-[11px]" style={{ color: 'var(--zw-text-secondary)' }}>{chart.wuxingJuName}</div>
            {currentDx && (
              <div className="text-[11px] text-zw-accent mt-0.5">
                {currentDx.startAge}~{currentDx.endAge}岁 · {currentDx.palaceName}
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 pt-3 flex flex-wrap gap-x-4 gap-y-1 text-[10px]"
          style={{ borderTop: '1px solid var(--zw-border)', color: 'var(--zw-text-tertiary)' }}>
          <span>{dateText}</span>
          <span>
            农历 {chart.displayLunarInfo.lunarYear}年 {formatTraditionalLunarDate(chart.displayLunarInfo.isLeapMonth ? -chart.displayLunarInfo.lunarMonth : chart.displayLunarInfo.lunarMonth, chart.displayLunarInfo.lunarDay)}
          </span>
          <span>{STEMS[chart.displayLunarInfo.yearStem]}{BRANCHES[chart.displayLunarInfo.yearBranch]}年 · {BRANCHES[chart.birthInfo.hour]}时</span>
          <span>命宫{BRANCHES[chart.mingGongBranch]} · 身宫{BRANCHES[chart.shenGongBranch]}</span>
        </div>
      </div>
      </motion.div>

      {/* ── 本命四化 ── */}
      {siHuaSummary.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55, duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
        >
        <div className="card-glass rounded-xl p-4">
          <div className="text-[10px] tracking-widest mb-3 flex items-center gap-2" style={{ color: 'var(--zw-text-tertiary)' }}>
            <span style={{ color: 'var(--zw-gold)', opacity: 0.6 }}>◆</span>
            本命四化
          </div>
          <div className="grid grid-cols-2 gap-2">
            {siHuaSummary.map(({ name, siHua, palaceName }) => {
              const colors: Record<string, { text: string; bg: string; border: string }> = {
                '禄': { text: 'var(--zw-success)', bg: 'var(--zw-green-trad-soft)', border: 'var(--zw-green-trad-soft)' },
                '权': { text: 'var(--zw-info)', bg: 'var(--zw-info-soft)', border: 'var(--zw-info-soft)' },
                '科': { text: 'var(--zw-warning)', bg: 'var(--zw-orange-trad-soft)', border: 'var(--zw-orange-trad-soft)' },
                '忌': { text: 'var(--zw-danger)', bg: 'var(--zw-red-trad-soft)', border: 'var(--zw-red-trad-soft)' },
              };
              const c = colors[siHua] || colors['禄'];
              return (
                <div key={name + siHua}
                  className="flex items-center justify-between px-3 py-2 rounded-lg text-[10px]"
                  style={{ background: c.bg, border: `1px solid ${c.border}`, color: c.text }}
                >
                  <span className="font-medium">{name}</span>
                  <div className="flex items-center gap-1.5 text-right">
                    <span style={{ opacity: 0.6 }} className="text-[9px]">{palaceName.replace('宫', '')}</span>
                    <span className="font-bold">化{siHua}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        </motion.div>
      )}

      {/* ── 格局识别 ── */}
      {patterns.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.72, duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
        >
        <div className="card-glass rounded-xl p-4">
          <div className="text-[10px] tracking-widest mb-3 flex items-center gap-2" style={{ color: 'var(--zw-text-tertiary)' }}>
            <span style={{ color: 'var(--zw-gold)', opacity: 0.6 }}>◉</span>
            格局识别
            <span className="text-[9px] ml-auto" style={{ color: 'var(--zw-text-tertiary)', opacity: 0.75 }}>{patterns.length}个格局</span>
          </div>
          <div className="space-y-2">
            {patterns.map((p, i) => {
              const st = PatternLevelStyle[p.level];
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.8 + i * 0.08 }}
                  className="card-inner rounded-lg p-3"
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${st.dot}`} />
                    <span className={`text-[11px] font-medium ${st.label}`}>{p.name}</span>
                    <div className="flex gap-1 ml-auto">
                      {p.palaces.slice(0, 2).map(pa => (
                        <span key={pa} className={`text-[8px] px-1.5 py-px rounded-full border ${st.badge}`}>
                          {pa.replace('宫', '')}
                        </span>
                      ))}
                    </div>
                  </div>
                  <p className="text-[10px] leading-relaxed pl-3.5" style={{ color: 'var(--zw-text-secondary)' }}>
                    {p.description}
                  </p>

                  {p.conditions && (
                    <div className="mt-2 pl-3.5 space-y-0.5">
                      {p.conditions.required.length > 0 && (
                        <div className="text-[9px] leading-relaxed" style={{ color: 'var(--zw-text-secondary)', opacity: 0.85 }}>
                          <span className="font-medium" style={{ color: 'var(--zw-gold)' }}>必须</span>
                          <span style={{ opacity: 0.6 }}> · </span>
                          {p.conditions.required.join('、')}
                        </div>
                      )}
                      {p.conditions.bonus && p.conditions.bonus.length > 0 && (
                        <div className="text-[9px] leading-relaxed" style={{ color: 'var(--zw-text-secondary)', opacity: 0.85 }}>
                          <span className="font-medium text-zw-success">加分</span>
                          <span style={{ opacity: 0.6 }}> · </span>
                          {p.conditions.bonus.join('、')}
                        </div>
                      )}
                      {p.conditions.breaking && p.conditions.breaking.length > 0 && (
                        <div className="text-[9px] leading-relaxed" style={{ color: 'var(--zw-text-secondary)', opacity: 0.85 }}>
                          <span className="font-medium text-zw-warning">破格</span>
                          <span style={{ opacity: 0.6 }}> · </span>
                          {p.conditions.breaking.join('、')}
                        </div>
                      )}
                    </div>
                  )}

                  {p.source && (
                    <div className="text-[9px] mt-1.5 pl-3.5" style={{ color: 'var(--zw-text-tertiary)', opacity: 0.5 }}>
                      出处 · {p.source}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>
        </motion.div>
      )}

      {/* ── 大限运程 ── */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.88, duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
      >
      <div className="card-glass rounded-xl p-4">
        <div className="text-[10px] tracking-widest mb-3 flex items-center gap-2" style={{ color: 'var(--zw-text-tertiary)' }}>
          <span className="text-zw-accent/60">◎</span>
          大限运程
        </div>
        <div className="grid grid-cols-3 gap-2">
          {chart.daXians.slice(0, 9).map((dx, i) => {
            const isCurrent = i === chart.currentDaXianIndex;
            return (
              <div
                key={i}
                className="text-[10px] px-2 py-2 rounded-lg text-center transition-colors"
                style={{
                  border: isCurrent
                    ? '1px solid var(--zw-accent)'
                    : '1px solid var(--zw-border)',
                  background: isCurrent ? 'var(--zw-accent-subtle)' : 'transparent',
                  color: isCurrent ? 'var(--zw-accent)' : 'var(--zw-text-tertiary)',
                }}
              >
                <div className="font-mono tabular-nums">{dx.startAge}~{dx.endAge}</div>
                <div className="text-[9px] mt-0.5" style={{ opacity: 0.7 }}>{dx.palaceName.replace('宫', '')}</div>
              </div>
            );
          })}
        </div>
      </div>
      </motion.div>
    </motion.div>
  );
}
