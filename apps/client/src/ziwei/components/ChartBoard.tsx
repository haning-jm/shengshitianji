import { useState, useMemo, useCallback, useLayoutEffect, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import type { ZiweiChart, Palace, Star } from '@/ziwei/core/types';
import { BRANCHES, STEMS } from '@/ziwei/core/constants';
import { formatTraditionalLunarDate, buildSiHuaOverlay } from '@/shared/utils/ziwei-share';
import PalaceCell from './PalaceCell';
import { IS_NATIVE_PHONE } from '@/shared/utils/viewport';
import type { TimeView } from './TimeNav';
import { Lunar } from 'lunar-javascript';
import { clsx } from 'clsx';

interface ChartBoardProps {
  /** 紫微命盘数据 */
  chart: ZiweiChart;
  /** 当前时间视图（本命/大限/流年/流月/流日/流时），决定宫位高亮与四化展示 */
  timeView: TimeView;
  /** 大限索引（缺省时取命盘当前大限），大限视图下用于定位高亮宫位 */
  daXianIndex?: number;
  /** 流年年号（时间视图为流年及以下层级时的年份基准） */
  liunianYear: number;
  /** 流月序号（可选，缺省按 1 月展示） */
  liuyueMonth?: number;
  /** 流日序号（可选，缺省按 1 日展示） */
  liuriDay?: number;
  /** 流时地支序号（可选，缺省按 0=子时展示） */
  liushiBranch?: number;
  /** 点击星曜时的回调 */
  onStarSelect?: (star: Star, palace: Palace) => void;
  /** 点击宫位时的回调（再次点击同一宫位会传 null 表示取消选中） */
  onPalaceSelect?: (palace: Palace | null) => void;
  /** 点击四化标识时的回调 */
  onSiHuaClick?: (starName: string, siHua: string, view: TimeView) => void;
  /** 外部指定的高亮宫位（优先级高于内部选中状态） */
  highlightedPalace?: Palace | null;
}

const BRANCH_GRID_POS: Record<number, [number, number]> = {
  5: [1, 1], 6: [1, 2], 7: [1, 3], 8: [1, 4],
  4: [2, 1], 9: [2, 4],
  3: [3, 1], 10: [3, 4],
  2: [4, 1], 1: [4, 2], 0: [4, 3], 11: [4, 4],
};

const BRANCH_SVG_POS: Record<number, [number, number]> = {
  5: [12.5, 12.5], 6: [37.5, 12.5], 7: [62.5, 12.5], 8: [87.5, 12.5],
  4: [12.5, 37.5], 9: [87.5, 37.5],
  3: [12.5, 62.5], 10: [87.5, 62.5],
  2: [12.5, 87.5], 1: [37.5, 87.5], 0: [62.5, 87.5], 11: [87.5, 87.5],
};

const CLOCKWISE_INDEX: Record<number, number> = {
  5: 0, 6: 1, 7: 2, 8: 3,
  9: 4, 10: 5,
  11: 6, 0: 7, 1: 8, 2: 9,
  3: 10, 4: 11,
};

function sortClockwise(branches: number[]): number[] {
  return [...branches].sort((a, b) => CLOCKWISE_INDEX[a] - CLOCKWISE_INDEX[b]);
}

function getSanFangSiZheng(branch: number): [number, number, number, number] {
  return [
    branch,
    (branch + 6) % 12,
    (branch + 4) % 12,
    (branch + 8) % 12,
  ];
}

const ANIMATION_ORDER = [5, 6, 7, 8, 9, 10, 11, 0, 1, 2, 3, 4];

export default function ChartBoard({
  chart, timeView, daXianIndex, liunianYear, liuyueMonth, liuriDay, liushiBranch,
  onStarSelect, onPalaceSelect, onSiHuaClick, highlightedPalace,
}: ChartBoardProps) {
  const [selectedBranch, setSelectedBranch] = useState<number | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  // PC/网页端：命盘随容器宽度等比放大（与六爻/梅花/八字一致）；手机端不缩放。
  // 紫微宫格为自适应布局（1fr），缩放前先固定基准布局宽，再按容器宽度 zoom 等比放大，
  // 宫格、文字、行高整体同步增大，保持正方形比例。
  const BOARD_BASE_WIDTH = 560;
  const wrapRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    if (IS_NATIVE_PHONE) return;
    const wrap = wrapRef.current;
    if (!wrap) return;
    // 以固定基准宽 560 计算 zoom；12px 阈值过滤滚动条出现/消失造成的宽度抖动，
    // 避免 zoom 微变 → 宫格高度微变 → 滚动条状态翻转 → 宽度再变的无限反馈（宫格发抖）。
    let lastWidth = 0;
    const compute = () => {
      const w = wrap.clientWidth;
      if (!w) return;
      if (lastWidth !== 0 && Math.abs(w - lastWidth) < 12) return;
      lastWidth = w;
      // 窄屏（笔记本/小窗口）允许缩小到 0.55 保证完整显示，宽屏放大上限 1.8
      const f = Math.min(Math.max(w / BOARD_BASE_WIDTH, 0.55), 1.8);
      const next = Number(f.toFixed(3));
      setZoom((prev) => (Math.abs(prev - next) < 1e-6 ? prev : next));
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [chart]);


  // 宫格等高：以最高宫格内容高度为准，统一所有行高。
  // 监听容器宽度变化（窗口缩放 / DPI 变化 / 侧边栏折叠）与字体加载完成，
  // 文字换行数变化时重算行高，避免行高与内容不匹配导致宫格变形。
  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;

    const measure = () => {
      // 先清除行高约束，让每个宫格显示自然高度
      grid.style.gridTemplateRows = '';
      const cells = grid.querySelectorAll('[data-palace-cell]');
      let maxHeight = 0;
      cells.forEach(cell => {
        const el = cell as HTMLElement;
        // 临时移除 height 约束测量内容自然高度
        el.style.height = 'auto';
        const h = el.offsetHeight;
        el.style.height = '';
        if (h > maxHeight) maxHeight = h;
      });
      if (maxHeight > 0) {
        if (IS_NATIVE_PHONE) {
          // Android 保持原内容高度
          grid.style.gridTemplateRows = `repeat(4, ${maxHeight}px)`;
        } else {
          // 归一化到布局坐标系（÷zoom）：gridTemplateRows 是 zoom 前的坐标，
          // 若用缩放后的 offsetWidth/offsetHeight 直接设置行高，宫格视觉高 = 140×zoom²，
          // 缩放时不成正方形，且行高与 zoom 互相反馈导致宫格发抖。
          const zoomNow = grid.offsetWidth / BOARD_BASE_WIDTH || 1;
          const cellWidthLayout = BOARD_BASE_WIDTH / 4;
          const rowHeight = Math.max(maxHeight / zoomNow, cellWidthLayout);
          grid.style.gridTemplateRows = `repeat(4, ${rowHeight}px)`;
        }
      }
    };

    // 首次测量
    measure();
    // 字体加载完成后重测（字体宽度差异影响换行与行高）
    if (document.fonts?.ready) {
      document.fonts.ready.then(measure).catch(() => {});
    }
    // 容器宽度变化时重测（窗口缩放 / DPI 变化导致宫格宽度变化、文字换行变化）
    let lastWidth = grid.getBoundingClientRect().width;
    const ro = new ResizeObserver(entries => {
      const w = entries[0].contentRect.width;
      if (Math.abs(w - lastWidth) > 0.5) {
        lastWidth = w;
        measure();
      }
    });
    ro.observe(grid);
    return () => ro.disconnect();
  }, [chart]);

  const palaceMap = useMemo(() => {
    const map: Record<number, Palace> = {};
    chart.palaces.forEach(p => { map[p.branch] = p; });
    return map;
  }, [chart.palaces]);

  const effectiveDaXianIndex = daXianIndex ?? chart.currentDaXianIndex;

  const overlayData = useMemo(() => {
    if (chart.scopeInfo && chart.scopeInfo.view !== 'mingpan') {
      return buildSiHuaOverlay(chart.scopeInfo.stemIndex);
    }
    return {};
  }, [chart.scopeInfo]);

  const overlayLabel = useMemo(() => {
    switch (timeView) {
      case 'daxian': return '限';
      case 'liunian': return '年';
      case 'liuyue': return '月';
      case 'liuri': return '日';
      case 'liushi': return '时';
      default: return undefined;
    }
  }, [timeView]);

  const bottomDateInfo = useMemo(() => {
    const bi = chart.birthInfo;
    let baZi = '';
    try {
      const lunar = Lunar.fromDate(new Date(bi.year, bi.month - 1, bi.day));
      // 年柱与盘面一致（立春换年）：直接用 chart.lunarInfo 的年干支。
      // 勿用 lunar.getYearGan()——那是春节换年，立春~春节窗口（如2027-2-4~2-6）出生者
      // 会显示与盘面年柱矛盾的天干（盘面四化/年柱均按立春换年）。
      const yearGan = STEMS[chart.lunarInfo.yearStem] ?? '';
      const yearZhi = BRANCHES[chart.lunarInfo.yearBranch] ?? '';
      const monthGan = lunar.getMonthGan();
      const monthZhi = lunar.getMonthZhi();
      const dayGan = lunar.getDayGan();
      const dayZhi = lunar.getDayZhi();
      const hourBranch = bi.hour;
      const hourZhi = BRANCHES[hourBranch] ?? '';
      const dayGanIndex = '甲乙丙丁戊己庚辛壬癸'.indexOf(dayGan);
      const hourGanIndex = dayGanIndex >= 0 ? (dayGanIndex * 2 + hourBranch) % 10 : 0;
      const hourGan = STEMS[hourGanIndex] ?? '';
      baZi = `${yearGan}${yearZhi} ${monthGan}${monthZhi} ${dayGan}${dayZhi} ${hourGan}${hourZhi}`;
    } catch {
      // 静默失败：无法计算四柱时仅不展示该信息
    }

    return (
      <div className="text-center">
        <div className="text-[0.5625rem] mb-px" style={{ color: 'var(--zw-text-secondary)' }}>
          {bi.year}年{bi.month}月{bi.day}日
        </div>
        <div className="text-[0.5625rem] mb-[0.1875rem]" style={{ color: 'var(--zw-text-secondary)' }}>
          {STEMS[chart.displayLunarInfo.yearStem]}{BRANCHES[chart.displayLunarInfo.yearBranch]}年 {formatTraditionalLunarDate(chart.displayLunarInfo.isLeapMonth ? -chart.displayLunarInfo.lunarMonth : chart.displayLunarInfo.lunarMonth, chart.displayLunarInfo.lunarDay)}
        </div>
        {baZi && (
          <div className="text-[0.625rem] font-mono tracking-[0.15em]" style={{ color: 'var(--zw-gold)' }}>
            {baZi}
          </div>
        )}
      </div>
    );
  }, [chart.birthInfo, chart.displayLunarInfo, chart.lunarInfo]);

  const handlePalaceClick = useCallback((branch: number) => {
    setSelectedBranch(prev => {
      const isDeselecting = prev === branch;
      const palace = palaceMap[branch];
      if (palace) onPalaceSelect?.(isDeselecting ? null : palace);
      return isDeselecting ? null : branch;
    });
  }, [palaceMap, onPalaceSelect]);

  const highlightBranch = highlightedPalace?.branch ?? selectedBranch;
  const sanFangRaw = highlightBranch !== null ? getSanFangSiZheng(highlightBranch) : null;
  const sanFangSorted = sanFangRaw ? sortClockwise([...sanFangRaw]) : null;
  const sanFangSet = sanFangSorted ? new Set(sanFangSorted) : null;

  return (
    <div
      ref={wrapRef}
      className={clsx(
        'w-full select-none chart-board',
        IS_NATIVE_PHONE ? '' : 'flex justify-center overflow-x-auto',
      )}
    >
      <div
        ref={contentRef}
        className="w-full"
        style={IS_NATIVE_PHONE ? undefined : { width: BOARD_BASE_WIDTH, zoom }}
      >
      <div
        ref={gridRef}
        className="grid rounded-xl overflow-hidden relative w-full"
        style={{
          gridTemplateColumns: '1fr 1fr 1fr 1fr',
          gridTemplateRows: 'auto auto auto auto',
          gap: '1px',
          background: 'var(--zw-border)',
          border: '1px solid var(--zw-border)',
          boxShadow: '0 4px 32px var(--zw-shadow-board)',
        }}
      >
        {ANIMATION_ORDER.map((branch, i) => {
          const [row, col] = BRANCH_GRID_POS[branch];
          const palace = palaceMap[branch];
          if (!palace) return null;
          return (
            <div key={branch} style={{ gridRow: row, gridColumn: col }}>
              <PalaceCell
                palace={palace}
                onClick={() => handlePalaceClick(branch)}
                onStarClick={(star) => onStarSelect?.(star, palace)}
                isSelected={selectedBranch === branch}
                isSanFang={!!(sanFangSet?.has(branch) && highlightBranch !== branch)}
                delay={i * 0.04}
                overlayStarSiHua={Object.keys(overlayData).length > 0 ? overlayData : undefined}
                overlayLabel={overlayLabel}
                onSiHuaClick={(starName, siHua) => onSiHuaClick?.(starName, siHua, timeView)}
              />
            </div>
          );
        })}

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5 }}
          className="group relative flex flex-col p-2 min-h-0 overflow-hidden"
          style={{
            gridRow: '2 / 4',
            gridColumn: '2 / 4',
            background: 'var(--zw-bg-primary)',
          }}
        >
          <div
            className="pointer-events-none select-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.06] group-hover:opacity-[0.10] transition-opacity duration-[400ms]"
            style={{ fontSize: '11.25rem', color: 'var(--zw-gold)', lineHeight: 1 }}
          >
            ☯
          </div>

          <div className="relative z-10 text-center pb-1.5 flex-shrink-0">
            <div className="text-[0.5625rem] tracking-[0.4em] font-semibold" style={{ color: 'var(--zw-gold)' }}>
              紫微斗数
            </div>
            <div className="mx-auto mt-[0.1875rem]" style={{ width: 24, height: 1, background: 'var(--zw-gold)', opacity: 0.5 }} />
          </div>

          <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-1.5 min-h-0">
            {(() => {
              const dx = effectiveDaXianIndex >= 0 ? chart.daXians[effectiveDaXianIndex] : undefined;
              let main = '本命盘';
              let sub = dx ? `${dx.startAge}–${dx.endAge}岁 · ${dx.palaceName}` : '';
              if (chart.scopeInfo) {
                main = `${chart.scopeInfo.stemName}${BRANCHES[chart.mingGongBranch]}`;
                switch (chart.scopeInfo.view) {
                  case 'mingpan':
                    main = '本命盘';
                    sub = dx ? `${dx.startAge}–${dx.endAge}岁 · ${dx.palaceName}` : '';
                    break;
                  case 'liunian':
                    main = `${liunianYear}年`;
                    sub = `${chart.scopeInfo.stemName}${BRANCHES[chart.mingGongBranch]} · ${chart.scopeInfo.label}`;
                    break;
                  case 'liuyue':
                    main = `${liunianYear}年${liuyueMonth ?? 1}月`;
                    sub = `${chart.scopeInfo.stemName}${BRANCHES[chart.mingGongBranch]} · ${chart.scopeInfo.label}`;
                    break;
                  case 'liuri':
                    main = `${liunianYear}年${liuyueMonth ?? 1}月${liuriDay ?? 1}日`;
                    sub = `${chart.scopeInfo.stemName}${BRANCHES[chart.mingGongBranch]} · ${chart.scopeInfo.label}`;
                    break;
                  case 'liushi':
                    main = `${BRANCHES[liushiBranch ?? 0]}时`;
                    sub = `${chart.scopeInfo.stemName}${BRANCHES[chart.mingGongBranch]} · ${chart.scopeInfo.label}`;
                    break;
                  case 'daxian':
                    sub = dx ? `${dx.startAge}–${dx.endAge}岁 · ${chart.scopeInfo.label}` : chart.scopeInfo.label;
                    break;
                  default:
                    sub = chart.scopeInfo.label;
                }
              }
              return (
                <motion.div
                  key={`${chart.scopeInfo?.view ?? 'mingpan'}-${chart.scopeInfo?.stemIndex ?? 0}-${chart.scopeInfo?.label ?? ''}`}
                  initial={{ opacity: 0.8, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3 }}
                  className="text-center"
                >
                  <div
                    className="font-light leading-none [text-shadow:0_0_18px_var(--zw-gold-glow)] group-hover:[text-shadow:0_0_18px_var(--zw-gold-glow-strong)] transition-[text-shadow] duration-[400ms]"
                    style={{ fontSize: 'clamp(1rem, 5vw, 1.75rem)', color: 'var(--zw-gold)', letterSpacing: '-0.02em' }}
                  >
                    {main}
                  </div>
                  {sub && (
                    <div className="mt-px text-[0.5625rem] tracking-[0.15em]" style={{ color: 'var(--zw-text-secondary)' }}>
                      {sub}
                    </div>
                  )}
                </motion.div>
              );
            })()}

            <div className="flex gap-[0.1875rem] justify-center mt-1">
              <div
                className="rounded-r-[0.1875rem] px-1 py-px flex items-baseline"
                style={{ borderLeft: '2px solid var(--zw-gold)', background: 'var(--zw-gold-soft)' }}
              >
                <span className="text-[0.5rem]" style={{ color: 'var(--zw-text-tertiary)' }}>命宫</span>
                <span className="text-[0.5625rem] font-semibold ml-0.5" style={{ color: 'var(--zw-gold)' }}>
                  {STEMS[palaceMap[chart.mingGongBranch]?.stem ?? chart.lunarInfo.yearStem]}{BRANCHES[chart.mingGongBranch]}
                </span>
              </div>
              <div
                className="rounded-r-[0.1875rem] px-1 py-px flex items-baseline"
                style={{ borderLeft: '2px solid var(--zw-info)', background: 'var(--zw-info-soft)' }}
              >
                <span className="text-[0.5rem]" style={{ color: 'var(--zw-text-tertiary)' }}>身宫</span>
                <span className="text-[0.5625rem] font-semibold ml-0.5" style={{ color: 'var(--zw-info)' }}>
                  {BRANCHES[chart.shenGongBranch]}
                </span>
              </div>
              <div
                className="rounded-r-[0.1875rem] px-1 py-px flex items-baseline"
                style={{ borderLeft: '2px solid var(--zw-gold-dark)', background: 'var(--zw-gold-dark-soft)' }}
              >
                <span className="text-[0.5rem]" style={{ color: 'var(--zw-text-tertiary)' }}>五行局</span>
                <span className="text-[0.5625rem] font-semibold ml-0.5" style={{ color: 'var(--zw-gold-dark)' }}>
                  {chart.wuxingJuName}
                </span>
              </div>
            </div>
          </div>

          <div className="relative z-10 pt-1.5 flex-shrink-0" style={{ borderTop: '1px solid var(--zw-gold-divider)' }}>
            {bottomDateInfo}
          </div>
        </motion.div>

        {sanFangRaw !== null && (() => {
          const p0 = BRANCH_SVG_POS[sanFangRaw[0]];
          const p1 = BRANCH_SVG_POS[sanFangRaw[1]];
          const p2 = BRANCH_SVG_POS[sanFangRaw[2]];
          const p3 = BRANCH_SVG_POS[sanFangRaw[3]];
          const dash = "5,4";
          const lines = [
            { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], stroke: "var(--zw-info-line)", sw: "2" },
            { x1: p0[0], y1: p0[1], x2: p2[0], y2: p2[1], stroke: "var(--zw-purple-line)", sw: "1.8" },
            { x1: p2[0], y1: p2[1], x2: p3[0], y2: p3[1], stroke: "var(--zw-purple-line)", sw: "1.8" },
            { x1: p3[0], y1: p3[1], x2: p0[0], y2: p0[1], stroke: "var(--zw-purple-line)", sw: "1.8" },
          ];
          const dots = [
            { cx: p0[0], cy: p0[1], r: 3.5, fill: "var(--zw-info-line-strong)" },
            { cx: p1[0], cy: p1[1], r: 2.5, fill: "var(--zw-purple-line-strong)" },
            { cx: p2[0], cy: p2[1], r: 2.5, fill: "var(--zw-purple-line-strong)" },
            { cx: p3[0], cy: p3[1], r: 2.5, fill: "var(--zw-purple-line-strong)" },
          ];
          return (
            <motion.div
              key={highlightBranch}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
              className="pointer-events-none"
              style={{ position: 'absolute', inset: 0, zIndex: 30 }}
            >
              <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" style={{ display: 'block' }}>
                {lines.map((l, i) => (
                  <line
                    key={i}
                    x1={`${l.x1}%`} y1={`${l.y1}%`}
                    x2={`${l.x2}%`} y2={`${l.y2}%`}
                    stroke={l.stroke}
                    strokeWidth={l.sw}
                    strokeDasharray={dash}
                    strokeLinecap="round"
                  />
                ))}
                {dots.map((d, i) => (
                  <circle
                    key={i}
                    cx={`${d.cx}%`} cy={`${d.cy}%`}
                    r={d.r}
                    fill={d.fill}
                    stroke="var(--zw-white-stroke)"
                    strokeWidth="0.8"
                  />
                ))}
              </svg>
            </motion.div>
          );
        })()}
      </div>
      </div>
    </div>
  );
}
