/**
 * 标准八字命盘可视化组件
 *
 * 展示内容：
 *   1. 命盘头信息（日主、月令、格局、用神、喜忌）
 *   2. 四柱方阵（天干/地支/藏干/十神/纳音/地势/神煞落点）
 *   3. 大运流年表
 *   4. 五行力量条
 *   5. 刑冲克害
 *   6. 胎元/命宫/身宫
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { BaziChart, ClashEvent, ClashSeverity, Pillar, ShenSha, WuXing } from '@/shared/bazi/types';
import { HOUR_BRANCHES } from '@/shared/types/form';
import { formatDate } from '@/shared/utils/date';
import { IS_NATIVE_PHONE } from '@/shared/utils/viewport';
import { clsx } from 'clsx';

interface BaziChartBoardProps {
  chart: BaziChart;
  compact?: boolean;       // 精简模式：隐藏命局摘要
  hideExtraPalaces?: boolean; // 隐藏胎元/命宫/身宫/起运
  fillHeight?: boolean;    // 等高模式：配合合婚等左右并排场景，容器拉伸使两盘底部对齐
  summaryHeight?: number;  // 等高模式下命局摘要卡统一最小高度（由外部测量两盘摘要内容最大值，避免固定值过大留白）
  className?: string;      // 外层容器类名，用于合婚等需要对齐的场景
}

const WUXING_ORDER: WuXing[] = ['木', '火', '土', '金', '水'];

const WUXING_COLORS: Record<WuXing, string> = {
  木: 'bg-green-600',
  火: 'bg-red-600',
  土: 'bg-yellow-600',
  金: 'bg-zinc-400',
  水: 'bg-blue-600',
};

const WUXING_TEXT: Record<WuXing, string> = {
  木: 'text-green-500',
  火: 'text-red-500',
  土: 'text-yellow-500',
  金: 'text-zinc-300',
  水: 'text-blue-500',
};

/** 由时辰索引取得显示标签（0=早子，12=晚子） */
function hourLabel(idx: number): string {
  if (idx === 12) return '晚子';
  if (idx === 0) return '早子';
  const found = HOUR_BRANCHES.find((b) => b.index === idx);
  return found ? found.label : String(idx);
}

function PillarCard({
  title,
  pillar,
  shenShas,
  highlight = false,
}: {
  title: string;
  pillar: Pillar;
  shenShas: ShenSha[];
  highlight?: boolean;
}) {
  return (
    <div
      className={clsx(
        'rounded-lg border p-2 text-center relative h-full flex flex-col',
        highlight
          ? 'border-zw-gold/40 bg-zw-gold/5'
          : 'border-zw-border bg-zw-bg-primary',
      )}
    >
      <div className=" text-[0.6875rem] text-zw-text-tertiary mb-0.5">{title}</div>
      <div className={`text-xl font-bold mb-0.5 ${highlight ? 'text-zw-gold' : 'text-zw-text-primary'}`}>
        {pillar.ganZhi}
      </div>
      <div className="flex items-center justify-center gap-1 text-[0.6875rem] mb-0.5">
        <span className={WUXING_TEXT[pillar.ganWuXing]}>
          {pillar.gan}{pillar.ganYinYang}{pillar.ganWuXing}
        </span>
        <span className="text-zw-text-tertiary">·</span>
        <span className={WUXING_TEXT[pillar.zhiWuXing]}>
          {pillar.zhi}{pillar.zhiWuXing}
        </span>
      </div>
      <div className="text-[0.6875rem] text-zw-text-secondary mb-0.5">
        {pillar.ganShiShen}
      </div>
      {/* 藏干区固定 3 行高度：藏干数量（1-3 个）不同时卡片高度仍一致 */}
      <div className="space-y-0.5 mb-0.5 min-h-[3.4rem]">
        {pillar.hideGan.map((g, i) => (
          <div key={g + i} className=" text-[0.6875rem] text-zw-text-tertiary">
            {g} · {pillar.hideGanShiShen[i]}
          </div>
        ))}
      </div>
      <div className=" text-[0.6875rem] text-zw-text-tertiary border-t border-zw-border pt-0.5 mt-auto">
        <div>{pillar.naYin} · {pillar.diShi}</div>
      </div>
      {/* 神煞区固定 3 行高度且始终渲染：无神煞也占位；神煞 1~3 行时卡片高度一致（文字完整显示不截断，超过 3 行的极少数自然增高） */}
      <div className="flex flex-wrap justify-center items-center gap-0.5 mt-0.5 min-h-[3.1rem]">
        {shenShas.map((s, i) => (
          <span key={s.name + i} className={clsx(
            'text-[0.5625rem] px-0.5',
            s.category === 'xiongsha' ? 'text-zw-danger'
              : s.category === 'guiren' ? 'text-zw-gold'
                : s.category === 'taohua' ? 'text-pink-400'
                  : 'text-zw-text-tertiary',
          )}>
            {s.name}
          </span>
        ))}
      </div>
    </div>
  );
}

function DaYunTable({ chart }: { chart: BaziChart }) {
  return (
    <div className="rounded-lg border border-zw-border bg-zw-bg-primary overflow-hidden">
      <div className="px-3 py-2 border-b border-zw-border bg-zw-bg-tertiary/30">
        <span className="text-xs font-semibold text-zw-gold text-center w-full block">大运表</span>
      </div>
      <div>
        <table className="w-full text-[0.6875rem] ">
          <thead className="bg-zw-bg-tertiary/20 text-zw-text-tertiary sticky top-0">
            <tr>
              <th className="px-2 py-1.5 text-left">序号</th>
              <th className="px-2 py-1.5 text-left">大运</th>
              <th className="px-2 py-1.5 text-left">干/支十神</th>
              <th className="px-2 py-1.5 text-left">年龄</th>
              <th className="px-2 py-1.5 text-left">公历</th>
            </tr>
          </thead>
          <tbody>
            {chart.daYuns.slice(1).map((dy, idx) => {
              const realIdx = idx + 1;
              const isCurrent = realIdx === chart.currentDaYunIndex;
              return (
                <tr
                  key={dy.index}
                  className={clsx(
                    'border-b border-zw-border/50 last:border-0',
                    isCurrent ? 'bg-zw-gold/5' : '',
                  )}
                >
                  <td className="px-2 py-1.5 text-zw-text-tertiary">
                    第{realIdx}运
                  </td>
                  <td className="px-2 py-1.5">
                    {dy.ganZhi ? (
                      <span className={isCurrent ? 'text-zw-gold font-medium' : 'text-zw-text-primary'}>
                        {dy.ganZhi}
                      </span>
                    ) : (
                      <span className="text-zw-text-tertiary">—</span>
                    )}
                  </td>
                  <td className="px-2 py-1.5 text-zw-text-secondary">
                    {dy.ganShiShen && dy.zhiShiShen
                      ? `${dy.ganShiShen}/${dy.zhiShiShen}`
                      : '—'}
                  </td>
                  <td className="px-2 py-1.5 text-zw-text-secondary">
                    {dy.ganZhi ? `${dy.startAge}-${dy.endAge}岁` : '—'}
                  </td>
                  <td className="px-2 py-1.5 text-zw-text-secondary">
                    {dy.ganZhi ? `${dy.startYear}-${dy.endYear}` : '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function WuXingBar({ chart }: { chart: BaziChart }) {
  const counts = useMemo(() => {
    const c: Record<WuXing, number> = { 金: 0, 木: 0, 水: 0, 火: 0, 土: 0 };
    const add = (wx: WuXing) => { c[wx] += 1; };
    Object.values(chart.pillars).forEach((p) => {
      add(p.ganWuXing);
      add(p.zhiWuXing);
    });
    return c;
  }, [chart]);

  const max = Math.max(...Object.values(counts));

  return (
    <div className="rounded-lg border border-zw-border bg-zw-bg-primary p-3">
      <div className="text-xs font-semibold text-zw-gold mb-2 text-center">五行力量（四柱八位）</div>
      <div className="space-y-2">
        {WUXING_ORDER.map((wx) => {
          const value = counts[wx];
          const pct = max > 0 ? (value / max) * 100 : 0;
          return (
            <div key={wx} className="flex items-center gap-2">
              <span className=" text-[0.6875rem] w-4 text-zw-text-secondary">{wx}</span>
              <div className="flex-1 h-2 bg-zw-bg-tertiary rounded-full overflow-hidden">
                <div
                  className={`h-full ${WUXING_COLORS[wx]} rounded-full`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className=" text-[0.6875rem] text-zw-text-tertiary w-4 text-right">{value}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ===== 刑冲克害面板 =====

const SEVERITY_STYLE: Record<ClashSeverity, { label: string; cls: string }> = {
  serious: { label: '重', cls: 'border-zw-danger/40 text-zw-danger bg-zw-danger/5' },
  moderate: { label: '中', cls: 'border-yellow-500/40 text-yellow-400 bg-yellow-500/5' },
  mild: { label: '轻', cls: 'border-zw-border text-zw-text-tertiary bg-zw-bg-tertiary' },
};

const PILLAR_LABEL_MAP: Record<string, string> = {
  year: '年', month: '月', day: '日', time: '时',
};

function ClashesPanel({ chart }: { chart: BaziChart }) {
  const clashes = chart.clashes;
  if (!clashes) return null;
  const sorted = [...clashes.events].sort((a, b) => {
    const order: Record<ClashSeverity, number> = { serious: 0, moderate: 1, mild: 2 };
    return (order[a.severity] ?? 9) - (order[b.severity] ?? 9);
  });

  return (
    <div className="rounded-lg border border-zw-border bg-zw-bg-primary p-3">
      <div className="flex items-center mb-2">
        <div className="flex-1" />
        <div className="text-xs font-semibold text-zw-gold text-center">刑冲克害</div>
        <div className="flex-1 flex justify-end">
          {clashes.dayPillarClashed && (
            <span className=" text-[0.6875rem] px-1.5 py-0.5 rounded border border-zw-danger/40 text-zw-danger bg-zw-danger/5">
              日支被冲/刑·婚灾
            </span>
          )}
          {clashes.dayPillarHarmed && !clashes.dayPillarClashed && (
            <span className=" text-[0.6875rem] px-1.5 py-0.5 rounded border border-yellow-500/40 text-yellow-400 bg-yellow-500/5">
              日支被害
            </span>
          )}
        </div>
      </div>
      {sorted.length === 0 ? (
        <div className=" text-[0.6875rem] text-zw-text-tertiary">原局无刑冲克害</div>
      ) : (
        <div className="space-y-1.5">
          {sorted.map((e, idx) => (
            <ClashEventRow key={idx} event={e} />
          ))}
        </div>
      )}
    </div>
  );
}

function ClashEventRow({ event }: { event: ClashEvent }) {
  const sev = SEVERITY_STYLE[event.severity];
  const pillarLabel = event.pillars.length > 0
    ? event.pillars.map((p) => PILLAR_LABEL_MAP[p] ?? p).join('/')
    : '';
  return (
    <div className={`rounded border px-2 py-1.5 ${sev.cls}`}>
      <div className="flex items-start gap-2">
        <span className=" text-[0.6875rem] font-semibold px-1 rounded bg-black/20 shrink-0">
          {sev.label}
        </span>
        <div className="flex-1 min-w-0">
          <div className=" text-[0.6875rem] font-medium">
            {event.label}
            {pillarLabel && <span className="text-zw-text-tertiary ml-1">[{pillarLabel}]</span>}
          </div>
          <div className=" text-[0.6875rem] text-zw-text-secondary mt-0.5">{event.description}</div>
        </div>
      </div>
    </div>
  );
}

export function BaziChartBoard({ chart, compact = false, hideExtraPalaces = false, fillHeight = false, summaryHeight = 0, className = '' }: BaziChartBoardProps) {
  const pillarShenShas = useMemo(() => {
    const map: Record<string, ShenSha[]> = {
      year: [], month: [], day: [], time: [],
    };
    chart.shenShas.forEach((s) => {
      map[s.pillar]?.push(s);
    });
    return map;
  }, [chart.shenShas]);

  const ys = chart.yongShen;
  const gj = chart.geju;

  // PC/网页端：命盘按固定基准宽排版后随容器等比缩放（与紫微盘 ChartBoard 一致）。
  // 不能用 w-max 自然宽作缩放基准——无限宽容器会使 flex-wrap（神煞）不再换行、
  // grid 列宽被内容横向膨胀成"伪自然宽"（实测约 1060px），导致 zoom 恒触底 0.55 且横向溢出。
  // 固定基准宽下内容按真实排版换行，zoom 由容器宽度决定，任意分辨率均完整显示。
  const BOARD_BASE_WIDTH = 560;
  const wrapRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    if (IS_NATIVE_PHONE) return;
    const wrap = wrapRef.current;
    if (!wrap) return;
    const compute = () => {
      // 窄屏（笔记本/小窗口）允许缩小到 0.55 保证完整显示，宽屏放大上限 1.8
      const f = Math.min(Math.max(wrap.clientWidth / BOARD_BASE_WIDTH, 0.55), 1.8);
      setZoom(Number(f.toFixed(3)));
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [chart]);

  return (
    <div
      ref={wrapRef}
      className={clsx(
        'w-full',
        fillHeight ? 'h-full' : '',
        IS_NATIVE_PHONE ? '' : 'flex justify-center overflow-x-auto',
        className,
      )}
    >
      <div
        className={clsx(
          'space-y-3',
          fillHeight ? 'h-full flex flex-col' : '',
          IS_NATIVE_PHONE ? '' : 'shrink-0',
        )}
        style={IS_NATIVE_PHONE ? { zoom } : { width: BOARD_BASE_WIDTH, zoom }}
      >
        {/* 命盘头信息：等高模式下由外部测量两盘摘要内容最大值统一高度（minHeight），
          两盘摘要卡等高 → 四柱方阵/五行力量/大运对齐；无固定过大值，消除卡内空白 */}
        {!compact && (
          <div
            data-summary-card
            className={clsx(
              'rounded-lg border border-zw-border bg-zw-bg-primary p-3 flex flex-col',
              fillHeight ? '' : 'min-h-[13rem] shrink-0',
            )}
            style={fillHeight && summaryHeight > 0 ? { minHeight: summaryHeight } : undefined}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-zw-gold">命局摘要</span>
              <span className=" text-[0.6875rem] text-zw-text-tertiary">
                {(() => {
                  const { birthInfo } = chart;
                  const genderText = birthInfo.gender === 'male' ? '男' : '女';
                  const solarText = `公历 ${formatDate(chart.solarYear, chart.solarMonth, chart.solarDay)}`;
                  if (birthInfo.calendarType === 'lunar' && birthInfo.lunarDate) {
                    const { year, month, day } = birthInfo.lunarDate;
                    const isLeap = month < 0;
                    const absMonth = Math.abs(month);
                    const lunarText = `农历 ${year}年${isLeap ? '闰' : ''}${absMonth}月${day}日`;
                    return `${lunarText} · ${solarText} · ${genderText}命`;
                  }
                  return `${solarText} · ${genderText}命`;
                })()}
              </span>
            </div>
            {chart.trueSolarTime.enabled && (
              <div className="mb-2 text-[0.6875rem] border border-zw-gold/20 bg-zw-gold/5 rounded px-2 py-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-zw-gold/80">真太阳时已校正</span>
                {(chart.birthInfo.province || chart.birthInfo.city || chart.birthInfo.county) && (
                  <span className="text-zw-text-secondary">
                    出生地：{[
                      chart.birthInfo.province?.replace(/省|市|自治区|壮族自治区|回族自治区|维吾尔自治区|特别行政区$/, ''),
                      chart.birthInfo.city,
                      chart.birthInfo.county,
                    ].filter(Boolean).join(' · ')}
                  </span>
                )}
                <span className="text-zw-text-secondary">
                  经度：东经{chart.trueSolarTime.longitude}°
                </span>
                <span className="text-zw-text-secondary">
                  北京时辰：{hourLabel(chart.trueSolarTime.beijingHourIdx)}时
                </span>
                <span className="text-zw-text-secondary">
                  真太阳时：{chart.trueSolarTime.trueSolarTimeText}
                  {chart.trueSolarTime.crossedDay && '（跨日）'}
                </span>
                <span className="text-zw-text-secondary">
                  校正值：{chart.trueSolarTime.offsetMinutes > 0 ? '+' : ''}{chart.trueSolarTime.offsetMinutes}分钟
                </span>
                {chart.trueSolarTime.beijingHourIdx !== chart.trueSolarTime.trueSolarHourIdx && (
                  <span className="text-zw-danger">
                    时辰变更：{hourLabel(chart.trueSolarTime.beijingHourIdx)}时 → {hourLabel(chart.trueSolarTime.trueSolarHourIdx)}时
                  </span>
                )}
              </div>
            )}
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[0.6875rem] ">
              <div>
                <span className="text-zw-text-tertiary">日主：</span>
                <span className="text-zw-gold font-medium">
                  {chart.dayMaster}（{chart.dayMasterYinYang}{chart.dayMasterWuXing}）
                </span>
              </div>
              <div>
                <span className="text-zw-text-tertiary">月令：</span>
                <span className="text-zw-text-primary">
                  {chart.pillars.month.ganZhi}
                </span>
              </div>
              <div>
                <span className="text-zw-text-tertiary">格局：</span>
                <span className="text-zw-text-primary">{gj?.primary ?? '未判'}</span>
              </div>
              <div>
                <span className="text-zw-text-tertiary">日主强弱：</span>
                <span className="text-zw-text-primary">{ys?.riZhuStrength ?? '未判'}</span>
              </div>
              <div>
                <span className="text-zw-text-tertiary">用神：</span>
                <span className="text-zw-gold font-medium">
                  {ys ? `${ys.yongShen}（${ys.type}）` : '—'}
                </span>
              </div>
              <div>
                <span className="text-zw-text-tertiary">喜神：</span>
                <span className={ys ? WUXING_TEXT[ys.xiShen] : 'text-zw-text-primary'}>
                  {ys?.xiShen ?? '—'}
                </span>
              </div>
              <div>
                <span className="text-zw-text-tertiary">忌神：</span>
                <span className={ys ? WUXING_TEXT[ys.jiShen] : 'text-zw-danger'}>
                  {ys?.jiShen ?? '—'}
                </span>
              </div>
              <div>
                <span className="text-zw-text-tertiary">仇神：</span>
                <span className={ys ? WUXING_TEXT[ys.chouShen] : 'text-zw-text-primary'}>
                  {ys?.chouShen ?? '—'}
                </span>
              </div>
            </div>
            {gj?.reason && (
              <div className="mt-2 text-[0.6875rem] text-zw-text-tertiary border-t border-zw-border pt-2">
                <span className="text-zw-gold/80">格局：</span>{gj.reason}
              </div>
            )}
            {ys?.reason && (
              <div className="mt-1 text-[0.6875rem] text-zw-text-tertiary">
                <span className="text-zw-gold/80">用神：</span>{ys.reason}
              </div>
            )}
          </div>
        )}

        {/* 四柱方阵 */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 shrink-0">
          <PillarCard title="年柱" pillar={chart.pillars.year} shenShas={pillarShenShas.year} />
          <PillarCard title="月柱" pillar={chart.pillars.month} shenShas={pillarShenShas.month} />
          <PillarCard title="日柱" pillar={chart.pillars.day} shenShas={pillarShenShas.day} highlight />
          <PillarCard title="时柱" pillar={chart.pillars.time} shenShas={pillarShenShas.time} />
        </div>

        {/* 大运 + 五行力量 + 神煞：content-start 使 grid 行高按内容（不拉伸），剩余空间留在区块底部，
          两盘大运表等高 → 五行力量卡位置对齐；flex-1 吸收盘高剩余，胎元 mt-auto 保证底部对齐 */}
        <div className={clsx('grid grid-cols-1 gap-3 content-start', fillHeight ? 'flex-1 min-h-0' : '')}>
          <div className="min-h-[20rem]">
            <DaYunTable chart={chart} />
          </div>
          <div className="space-y-3 min-h-[10rem]">
            <WuXingBar chart={chart} />
            <ClashesPanel chart={chart} />
          </div>
        </div>

        {/* 胎元/命宫/身宫 + 起运 */}
        {!hideExtraPalaces && (
          <div className={clsx('rounded-lg border border-zw-border bg-zw-bg-primary p-2 shrink-0', fillHeight ? 'mt-auto' : '')}>
            <div className="grid grid-cols-4 gap-2 text-[0.6875rem]">
              <div className="text-center min-w-0">
                <div className="text-[0.6875rem] text-zw-text-tertiary mb-0.5 whitespace-nowrap">胎元</div>
                <div className="text-zw-text-primary font-medium">{chart.taiYuan}</div>
              </div>
              <div className="text-center min-w-0">
                <div className="text-[0.6875rem] text-zw-text-tertiary mb-0.5 whitespace-nowrap">命宫</div>
                <div className="text-zw-text-primary font-medium">{chart.mingGong}</div>
              </div>
              <div className="text-center min-w-0">
                <div className="text-[0.6875rem] text-zw-text-tertiary mb-0.5 whitespace-nowrap">身宫</div>
                <div className="text-zw-text-primary font-medium">{chart.shenGong}</div>
              </div>
              <div className="text-center min-w-0">
                <div className="text-[0.6875rem] text-zw-text-tertiary mb-0.5 whitespace-nowrap">起运</div>
                <div className="text-zw-text-primary font-medium whitespace-nowrap">
                  {chart.yunStart.startYear}岁{chart.yunStart.startMonth}月
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
