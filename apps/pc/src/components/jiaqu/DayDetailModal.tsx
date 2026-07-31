/**
 * 嫁娶择日 - 单日详情弹窗 V2（四层折叠式推导过程）
 *
 * 面向不懂命理的用户，逐层展示通书过滤、八字规则、四柱比对、时辰吉凶。
 */
import { useState, useMemo, useEffect } from 'react';
import { buildProcessLayers } from '@/core/bazi/jiaqu';
import type { JiaquDayResult, ProcessLayer, ProcessItem } from '@/core/bazi/jiaqu';
import type { BaziChart } from '@/core/bazi/types';
import { InfoRow, WEEKDAY_CN, XINGJIA_COLOR } from './helpers';

export function DayDetailModalV2({
  day, brideChart, groomChart, onClose,
}: {
  day: JiaquDayResult;
  brideChart: BaziChart;
  groomChart: BaziChart;
  onClose: () => void;
}) {
  const layers = useMemo(
    () => buildProcessLayers(day, brideChart, groomChart),
    [day, brideChart, groomChart],
  );

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
      onClick={onClose}
    >
      <div
        className="w-[640px] max-h-[85vh] overflow-y-auto bg-zw-bg-secondary rounded-lg border border-zw-border shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 弹窗头 */}
        <div className="px-4 py-3 border-b border-zw-border flex items-center justify-between sticky top-0 bg-zw-bg-secondary z-10">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-zw-text-primary">
              {day.solar.year}年{day.solar.month}月{day.solar.day}日 周{WEEKDAY_CN[day.solar.weekday]}
            </span>
            <span className="text-xs text-zw-text-tertiary">{day.lunarText}</span>
            <span
              className="inline-block px-2 py-0.5 rounded text-white text-xs"
              style={{ background: day.passed ? 'var(--zw-green-trad)' : 'var(--zw-red-trad)' }}
            >
              {day.passed ? '可用' : '不可用'}
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-zw-text-tertiary hover:text-zw-text-primary text-lg leading-none"
          >
            ×
          </button>
        </div>

        <div className="p-4 space-y-3 text-xs">
          {/* 4 层推导过程 */}
          {layers.map((layer) => (
            <ProcessLayerSection key={layer.id} layer={layer} />
          ))}

          {/* 通书宜忌吉神凶煞 */}
          <div className="border-t border-zw-border pt-3 space-y-2">
            <div className="text-sm font-medium text-zw-text-primary">通书宜忌</div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
              <InfoRow label="日柱" tooltip="当日天干地支，依农历日推算" value={day.dayGanZhi} />
              <InfoRow label="月柱" tooltip="当月天干地支，依农历月推算" value={day.monthGanZhi} />
              <InfoRow label="建除" tooltip="建除十二神：建/除/满/平/定/执/破/危/成/收/开/闭，建除满平定执吉，破危凶" value={day.zhiXing} />
              <InfoRow label="黄黑道" tooltip="十二天神轮值：青龙/明堂/金柜/天德/玉堂/司命为黄道吉，天刑/朱雀/白虎/天牢/玄武/勾陈为黑道凶" value={`${day.tianShen}（${day.tianShenType}）`} />
              <InfoRow
                label="行嫁月份"
                tooltip="依女命年支推算：大利最吉，小利次吉，妨翁姑/妨父母/妨夫主/妨女身依次不吉"
                value={day.xingJiaType}
                valueColor={XINGJIA_COLOR[day.xingJiaType]}
              />
              <InfoRow label="嫁娶周堂" tooltip="嫁娶周堂定局：第/堂/厨/灶为吉位，夫/妇位大凶断不可用，翁/姑位须看翁姑是否健在" value={day.zhouTang} />
              <InfoRow label="红鸾" tooltip="红鸾星到日，主婚嫁喜庆，大吉之兆" value={day.hongLuan ? '✓ 命中' : '—'} valueColor={day.hongLuan ? 'var(--zw-green-trad)' : undefined} />
              <InfoRow label="天喜" tooltip="天喜星到日，主添丁进口，婚嫁大吉" value={day.tianXi ? '✓ 命中' : '—'} valueColor={day.tianXi ? 'var(--zw-green-trad)' : undefined} />

              {/* 二十八宿 */}
              {day.bazi?.xiu && (
                <InfoRow
                  label="值日星宿"
                  tooltip="二十八宿轮流值日：吉星（房/室/斗/角/尾等）利婚嫁，凶星（氐/虚/昴/觜等）忌婚嫁"
                  value={`${day.bazi.xiu.name}（${day.bazi.xiu.zheng}${day.bazi.xiu.animal}·${day.bazi.xiu.gong}方·${day.bazi.xiu.luck}）`}
                  valueColor={day.bazi.xiu.luck === '吉' ? 'var(--zw-green-trad)' : 'var(--zw-red-trad)'}
                />
              )}

              {/* 娶亲/送亲忌宜 */}
              {day.bazi?.qinSongShen && (
                <>
                  <InfoRow label="娶亲送亲宜" tooltip="娶亲/送亲队伍中，这些属相的人适宜担任角色" value={day.bazi.qinSongShen.yi.join('、')} valueColor="var(--zw-green-trad)" />
                  <InfoRow label="娶亲送亲忌" tooltip="娶亲/送亲队伍中，这些属相的人不适宜在场，回避为吉" value={day.bazi.qinSongShen.ji.join('、')} valueColor="var(--zw-red-trad)" />
                </>
              )}
            </div>

            {/* 宜 */}
            <div>
              <div className="text-zw-text-secondary mb-1">宜</div>
              <div className="flex flex-wrap gap-1">
                {day.yi.length === 0 ? (
                  <span className="text-zw-text-tertiary">无</span>
                ) : (
                  day.yi.map((s) => (
                    <span key={s} className="px-1.5 py-0.5 rounded bg-[var(--zw-green-trad)]/10 text-[var(--zw-green-trad)]">
                      {s}
                    </span>
                  ))
                )}
              </div>
            </div>

            {/* 忌 */}
            <div>
              <div className="text-zw-text-secondary mb-1">忌</div>
              <div className="flex flex-wrap gap-1">
                {day.ji.length === 0 ? (
                  <span className="text-zw-text-tertiary">无</span>
                ) : (
                  day.ji.map((s) => (
                    <span key={s} className="px-1.5 py-0.5 rounded bg-[var(--zw-red-trad)]/10 text-[var(--zw-red-trad)]">
                      {s}
                    </span>
                  ))
                )}
              </div>
            </div>

            {/* 吉神 */}
            <div>
              <div className="text-zw-text-secondary mb-1">吉神宜趋</div>
              <div className="flex flex-wrap gap-1">
                {day.jiShen.length === 0 ? (
                  <span className="text-zw-text-tertiary">无</span>
                ) : (
                  day.jiShen.map((s) => (
                    <span key={s} className="px-1.5 py-0.5 rounded bg-zw-bg-tertiary text-zw-text-secondary">
                      {s}
                    </span>
                  ))
                )}
              </div>
            </div>

            {/* 凶煞 */}
            <div>
              <div className="text-zw-text-secondary mb-1">凶煞宜忌</div>
              <div className="flex flex-wrap gap-1">
                {day.xiongSha.length === 0 ? (
                  <span className="text-zw-text-tertiary">无</span>
                ) : (
                  day.xiongSha.map((s) => (
                    <span key={s} className="px-1.5 py-0.5 rounded bg-[var(--zw-red-trad)]/10 text-[var(--zw-red-trad)]">
                      {s}
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* 否决原因 */}
          {!day.passed && day.blockReasons.length > 0 && (
            <div>
              <div className="text-[var(--zw-red-trad)] mb-1">硬过滤否决原因</div>
              <div className="space-y-0.5">
                {day.blockReasons.map((s, i) => (
                  <div key={i} className="text-[var(--zw-red-trad)]">
                    · {s}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** 过程展示层（折叠面板） */
function ProcessLayerSection({ layer }: { layer: ProcessLayer }) {
  const [open, setOpen] = useState(layer.defaultOpen);
  return (
    <div className="border border-zw-border rounded">
      <button
        onClick={() => setOpen(!open)}
        className="w-full px-3 py-2 flex items-center justify-between text-left hover:bg-zw-bg-tertiary"
      >
        <span className="text-sm font-medium text-zw-text-primary">
          {layer.title}
          <span className="text-zw-text-tertiary ml-2">({layer.items.length})</span>
        </span>
        <span className="text-zw-text-tertiary">{open ? '▾' : '▸'}</span>
      </button>
      {open && (
        <div className="px-3 py-2 space-y-1.5 border-t border-zw-border">
          {layer.items.map((item, i) => (
            <ProcessItemRow key={i} item={item} />
          ))}
          {layer.items.length === 0 && (
            <div className="text-zw-text-tertiary">无数据</div>
          )}
        </div>
      )}
    </div>
  );
}

/** 过程展示项（带颜色左边框） */
function ProcessItemRow({ item }: { item: ProcessItem }) {
  const color =
    item.verdict === 'fail' ? 'var(--zw-red-trad)'
      : item.verdict === 'pass' ? 'var(--zw-green-trad)'
        : item.verdict === 'good' ? 'var(--zw-green-trad)'
          : 'var(--zw-gray-muted)';
  return (
    <div className="border-l-2 pl-2 py-0.5" style={{ borderColor: color }}>
      <div className="flex items-center justify-between">
        <span className="font-medium text-zw-text-primary">{item.label}</span>
        {item.conclusion && (
          <span style={{ color }}>
            {item.verdict === 'good' && '✓ '}
            {item.conclusion}
          </span>
        )}
      </div>
      {item.source && (
        <div className="text-zw-text-tertiary text-[11px]">出处：{item.source}</div>
      )}
      {item.condition && (
        <div className="text-zw-text-tertiary text-[11px] italic">条件：{item.condition}</div>
      )}
      {item.fact && (
        <div className="text-zw-text-secondary">{item.fact}</div>
      )}
    </div>
  );
}