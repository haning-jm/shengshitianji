import type { ZiweiChart } from '@/core/ziwei/types';

import { formatTraditionalLunarDate } from '@/core/ziwei/share';

const BRANCH_NAMES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

// P2-2修复：布局与 ChartBoard 的 BRANCH_GRID_POS 保持一致
const ZHIWEI_LAYOUT: Array<{ branch: number; row: number; col: number }> = [
  { branch: 5, row: 1, col: 1 }, { branch: 6, row: 1, col: 2 }, { branch: 7, row: 1, col: 3 }, { branch: 8, row: 1, col: 4 },
  { branch: 4, row: 2, col: 1 }, { branch: 9, row: 2, col: 4 },
  { branch: 3, row: 3, col: 1 }, { branch: 10, row: 3, col: 4 },
  { branch: 2, row: 4, col: 1 }, { branch: 1, row: 4, col: 2 }, { branch: 0, row: 4, col: 3 }, { branch: 11, row: 4, col: 4 },
];

interface ShareCardProps {
  chart: ZiweiChart;
  highlight?: string;
}

export function ShareCardCanvas({ chart, highlight }: ShareCardProps) {
  const mingPalace = chart.palaces.find((p) => p.branch === chart.mingGongBranch);
  const mingMajorStars = mingPalace?.stars.filter((s) => s.type === 'major').map((s) => s.name) ?? [];
  const mingStarStr = mingMajorStars.length > 0 ? mingMajorStars.join('·') : '空宫';
  const mingBranchName = BRANCH_NAMES[chart.mingGongBranch] || '';
  const shenBranchName = BRANCH_NAMES[chart.shenGongBranch] || '';
  const dx = chart.daXians?.[chart.currentDaXianIndex];
  const birth = chart.birthInfo;

  const cells = ZHIWEI_LAYOUT.map((slot) => {
    const palace = chart.palaces.find((p) => p.branch === slot.branch);
    const majors = palace?.stars.filter((s) => s.type === 'major') ?? [];
    const isMing = palace?.branch === chart.mingGongBranch;
    const isShen = palace?.branch === chart.shenGongBranch;
    return { ...slot, palace, majors, isMing, isShen };
  });

  return (
    <div
      id="share-card"
      className="relative flex flex-col overflow-hidden"
      style={{
        width: '680px',
        height: '420px',
        background: 'linear-gradient(135deg, #fef9eb 0%, #f7e8c4 60%, #efd8a0 100%)',
        padding: '20px 28px',
        fontFamily: '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Microsoft JhengHei", sans-serif',
        boxSizing: 'border-box',
        borderRadius: '14px',
      }}
    >
      <div
        className="absolute rounded-full"
        style={{
          top: '-60px',
          left: '-60px',
          width: '180px',
          height: '180px',
          background: 'radial-gradient(circle, rgba(184,146,42,0.18) 0%, transparent 70%)',
        }}
      />
      <div
        className="absolute rounded-full"
        style={{
          bottom: '-50px',
          right: '-50px',
          width: '160px',
          height: '160px',
          background: 'radial-gradient(circle, rgba(196,90,45,0.12) 0%, transparent 70%)',
        }}
      />

      <div
        className="relative z-[1] flex items-center justify-between mb-3.5"
        style={{ marginBottom: '14px' }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="rounded-full flex items-center justify-center text-white font-bold"
            style={{
              width: '34px',
              height: '34px',
              background: 'linear-gradient(135deg, #d4a948 0%, #b8922a 100%)',
              fontSize: '15px',
            }}
          >
            紫
          </div>
          <div>
            <div
              style={{
                fontSize: '15px',
                color: '#3d2f10',
                fontWeight: 600,
                letterSpacing: '0.12em',
                lineHeight: 1.2,
              }}
            >
              紫微命盘
            </div>
            <div
              className="mt-0.5"
              style={{ fontSize: '9px', color: '#a89b7c', letterSpacing: '0.18em' }}
            >
              倪海夏正宗 · ZI WEI
            </div>
          </div>
        </div>
        <div className="flex flex-col items-end">
          <div className="text-[10px]" style={{ color: '#6b5d3f', letterSpacing: '0.05em' }}>
            {birth.calendarType === 'lunar' && birth.lunarDate
              ? `农历 ${birth.lunarDate.year}年 ${formatTraditionalLunarDate(birth.lunarDate.month, birth.lunarDate.day)}（公历 ${birth.year}-${birth.month}-${birth.day}）`
              : `公历 ${birth.year}-${birth.month}-${birth.day}`}
            <span style={{ margin: '0 4px', color: '#b8922a' }}>·</span>
            {BRANCH_NAMES[birth.hour]}时
            <span style={{ margin: '0 4px', color: '#b8922a' }}>·</span>
            {birth.gender === 'male' ? '男命' : '女命'}
            {birth.city && (
              <>
                <span style={{ margin: '0 4px', color: '#b8922a' }}>·</span>
                {birth.city}
              </>
            )}
          </div>
          <div
            className="mt-0.5"
            style={{ fontSize: '8px', color: '#b8922a', letterSpacing: '0.08em' }}
          >
            盛世天机
          </div>
        </div>
      </div>

      <div
        className="relative z-[1] flex gap-4 flex-1"
        style={{ minHeight: 0 }}
      >
        <div
          className="grid grid-cols-4 grid-rows-4"
          style={{
            width: '300px',
            height: '288px',
            background: 'rgba(255,255,255,0.5)',
            border: '1px solid rgba(184,146,42,0.3)',
            borderRadius: '8px',
            padding: '6px',
            gap: '3px',
          }}
        >
          {cells.map((cell, i) => {
            if ((cell.row === 1 || cell.row === 2) && (cell.col === 1 || cell.col === 2)) return null;
            return (
              <div
                key={i}
                className="flex flex-col relative overflow-hidden"
                style={{
                  gridRow: cell.row + 1,
                  gridColumn: cell.col + 1,
                  background: cell.isMing ? 'rgba(184,146,42,0.18)' : 'rgba(255,255,255,0.6)',
                  border: cell.isMing ? '1.5px solid #b8922a' : '0.5px solid rgba(184,146,42,0.2)',
                  borderRadius: '4px',
                  padding: '4px 5px',
                }}
              >
                <div
                  className="flex justify-between items-center"
                  style={{
                    fontSize: '8px',
                    color: cell.isMing ? '#8b6a14' : '#a89b7c',
                    letterSpacing: '0.05em',
                  }}
                >
                  <span style={{ fontWeight: cell.isMing ? 700 : 400 }}>
                    {cell.palace?.name || ''}
                    {cell.isShen ? '·身' : ''}
                  </span>
                  <span style={{ fontSize: '7px', opacity: 0.7 }}>{BRANCH_NAMES[cell.branch]}</span>
                </div>
                <div
                  className="flex flex-col flex-1 justify-center"
                  style={{ marginTop: '2px', gap: '1px' }}
                >
                  {cell.majors.length > 0 ? (
                    cell.majors.slice(0, 2).map((s, j) => (
                      <div
                        key={j}
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          color: cell.isMing ? '#8b6a14' : '#3d2f10',
                          letterSpacing: '0.02em',
                          lineHeight: 1.1,
                        }}
                      >
                        {s.name}
                        {s.siHua ? (
                          <span style={{ fontSize: '8px', color: '#c45a2d', marginLeft: '1px' }}>
                            {s.siHua}
                          </span>
                        ) : null}
                      </div>
                    ))
                  ) : (
                    <div style={{ fontSize: '9px', color: '#a89b7c', fontStyle: 'italic' }}>空宫</div>
                  )}
                </div>
              </div>
            );
          })}

          <div
            className="flex flex-col items-center justify-center"
            style={{
              gridRow: '2 / 4',
              gridColumn: '2 / 4',
              background: 'rgba(184,146,42,0.06)',
              border: '0.5px dashed rgba(184,146,42,0.3)',
              borderRadius: '4px',
            }}
          >
            <div style={{ fontSize: '8px', color: '#a89b7c', letterSpacing: '0.2em', marginBottom: '4px' }}>
              ZI WEI
            </div>
            <div
              style={{
                fontSize: '14px',
                color: '#3d2f10',
                fontWeight: 600,
                letterSpacing: '0.1em',
              }}
            >
              紫微斗数
            </div>
            <div style={{ fontSize: '10px', color: '#6b5d3f', marginTop: '6px' }}>命宫 · {mingBranchName}</div>
            <div style={{ fontSize: '10px', color: '#6b5d3f' }}>身宫 · {shenBranchName}</div>
            <div
              style={{
                fontSize: '10px',
                color: '#6b5d3f',
                marginTop: '4px',
                fontWeight: 600,
              }}
            >
              {chart.wuxingJuName}
            </div>
          </div>
        </div>

        <div className="flex-1 flex flex-col justify-between">
          <div>
            <div
              style={{
                fontSize: '10px',
                color: '#a89b7c',
                letterSpacing: '0.25em',
                marginBottom: '2px',
              }}
            >
              命 宫 · {mingBranchName}
            </div>
            <div
              style={{
                fontSize: '52px',
                fontWeight: 800,
                color: '#8b6a14',
                letterSpacing: '0.03em',
                lineHeight: 1,
                marginBottom: '12px',
              }}
            >
              {mingStarStr}
            </div>

            {highlight && (
              <div
                className="font-medium"
                style={{
                  fontSize: '12px',
                  color: '#5b4c2e',
                  padding: '8px 10px',
                  background: 'rgba(255,255,255,0.5)',
                  borderLeft: '3px solid #b8922a',
                  borderRadius: '4px',
                  letterSpacing: '0.04em',
                  marginBottom: '12px',
                }}
              >
                {highlight}
              </div>
            )}
          </div>

          <div>
            {dx && (
              <div
                className="mb-2.5"
                style={{ fontSize: '11px', color: '#3d2f10', letterSpacing: '0.05em' }}
              >
                <span style={{ color: '#a89b7c' }}>当前大限 </span>
                <span style={{ fontWeight: 600 }}>
                  {dx.startAge}–{dx.endAge} 岁 · {dx.palaceName}
                </span>
              </div>
            )}
            <div
              style={{
                padding: '10px 12px',
                background: 'linear-gradient(135deg, rgba(212,169,72,0.18) 0%, rgba(184,146,42,0.08) 100%)',
                border: '1px solid rgba(184,146,42,0.3)',
                borderRadius: '6px',
              }}
            >
              <div
                style={{
                  fontSize: '11px',
                  color: '#3d2f10',
                  fontWeight: 600,
                  letterSpacing: '0.08em',
                  lineHeight: 1.4,
                }}
              >
                紫微为门 · 天地人为路
              </div>
              <div
                style={{
                  fontSize: '10px',
                  color: '#8b6a14',
                  fontWeight: 600,
                  letterSpacing: '0.08em',
                  lineHeight: 1.4,
                  marginTop: '2px',
                }}
              >
                倪海夏为师 · 答疑伴学
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export async function captureShareCard(): Promise<string | null> {
  try {
    const html2canvas = (await import('html2canvas')).default;
    const node = document.getElementById('share-card');
    if (!node) return null;

    // UX2修复：html2canvas 会被祖先的 transform: scale 影响导致渲染坐标错位
    // 截图前临时移除所有祖先的 transform，截完后恢复
    const ancestors: Array<{ el: HTMLElement; transform: string }> = [];
    let parent = node.parentElement;
    while (parent && parent !== document.body) {
      const style = window.getComputedStyle(parent);
      if (style.transform && style.transform !== 'none') {
        ancestors.push({ el: parent, transform: parent.style.transform });
        parent.style.transform = 'none';
      }
      parent = parent.parentElement;
    }

    try {
      const canvas = await html2canvas(node, {
        scale: 2,
        useCORS: true,
        backgroundColor: null,
        logging: false,
      });
      return canvas.toDataURL('image/png');
    } finally {
      // 恢复祖先 transform
      ancestors.forEach(({ el, transform }) => {
        el.style.transform = transform;
      });
    }
  } catch (e) {
    console.error('captureShareCard failed', e);
    return null;
  }
}

export function buildShareText(chart: ZiweiChart): string {
  const birth = chart.birthInfo;
  const mingPalace = chart.palaces.find((p) => p.branch === chart.mingGongBranch);
  const mingMajorStars = mingPalace?.stars.filter((s) => s.type === 'major').map((s) => s.name) ?? [];
  const mingStarStr = mingMajorStars.length > 0 ? mingMajorStars.join('·') : '空宫';
  const dateText = birth.calendarType === 'lunar' && birth.lunarDate
    ? `农历 ${birth.lunarDate.year}年 ${formatTraditionalLunarDate(birth.lunarDate.month, birth.lunarDate.day)}（公历 ${birth.year}-${birth.month}-${birth.day}）`
    : `公历 ${birth.year}-${birth.month}-${birth.day}`;
  const dx = chart.daXians?.[chart.currentDaXianIndex];
  const lines = [
    `✦ 紫微命盘分享`,
    `${birth.name || '未命名命盘'} · ${birth.gender === 'male' ? '男命' : '女命'}`,
    `出生：${dateText} ${BRANCH_NAMES[birth.hour]}时`,
    `命宫：${BRANCH_NAMES[chart.mingGongBranch]}宫 · ${mingStarStr}`,
    `五行局：${chart.wuxingJuName}`,
    dx ? `当前大限：${dx.startAge}–${dx.endAge} 岁 · ${dx.palaceName}` : '',
    `—— 盛世天机 · 倪海夏正宗 ——`,
  ];
  return lines.filter(Boolean).join('\n');
}

export function downloadDataURL(dataURL: string, filename: string) {
  const link = document.createElement('a');
  link.href = dataURL;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
