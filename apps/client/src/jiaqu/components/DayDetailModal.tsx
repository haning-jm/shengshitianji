/**
 * 嫁娶择日 - 单日详情弹窗（简化版）
 *
 * 展示当日公历、农历、日柱、黄黑道、周堂、星宿、宜忌等关键信息。
 */
import type { JiaquDayResult } from '@/jiaqu/core';
import { InfoRow } from './helpers';
import { WEEKDAY_CN, XINGJIA_COLOR } from '@/jiaqu/core/constants';

export function DayDetailModal({
  day, onClose,
}: {
  day: JiaquDayResult;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0"
      onClick={onClose}
    >
      <div
        className="w-full max-h-[80vh] overflow-y-auto bg-zw-bg-secondary rounded-t-lg border border-zw-border shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-2 py-1.5 border-b border-zw-border flex items-center justify-between sticky top-0 bg-zw-bg-secondary z-10">
          <div className="flex items-center gap-1.5">
            <span className=" text-[0.6875rem] font-semibold text-zw-text-primary">
              {day.solar.year}年{day.solar.month}月{day.solar.day}日 周{WEEKDAY_CN[day.solar.weekday]}
            </span>
            <span className=" text-[0.6875rem] text-zw-text-tertiary">{day.lunarText}</span>
            <span
              className="inline-block px-1.5 py-0.5 rounded text-white text-[0.6875rem] "
              style={{ background: day.passed ? 'var(--zw-green-trad)' : 'var(--zw-red-trad)' }}
            >
              {day.passed ? '可用' : '不可用'}
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-zw-text-tertiary hover:text-zw-text-primary text-base leading-none"
          >
            ×
          </button>
        </div>

        <div className="p-2 space-y-2 text-[0.6875rem] ">
          <div className="grid grid-cols-2 gap-x-2 gap-y-1">
            <InfoRow label="日柱" tooltip="当日天干地支，依农历日推算" value={day.dayGanZhi} />
            <InfoRow label="月柱" tooltip="当月天干地支，依农历月推算" value={day.monthGanZhi} />
            <InfoRow label="建除" tooltip="建除十二神：建/除/满/平/定/执/破/危/成/收/开/闭" value={day.zhiXing} />
            <InfoRow label="黄黑道" tooltip="十二天神轮值" value={`${day.tianShen}（${day.tianShenType}）`} />
            <InfoRow
              label="行嫁月份"
              tooltip="依女命年支推算"
              value={day.xingJiaType}
              valueColor={XINGJIA_COLOR[day.xingJiaType]}
            />
            <InfoRow label="嫁娶周堂" tooltip="嫁娶周堂定局" value={day.zhouTang} />
            <InfoRow label="红鸾" value={day.hongLuan ? '✓ 命中' : '—'} valueColor={day.hongLuan ? 'var(--zw-green-trad)' : undefined} />
            <InfoRow label="天喜" value={day.tianXi ? '✓ 命中' : '—'} valueColor={day.tianXi ? 'var(--zw-green-trad)' : undefined} />
            {day.bazi?.xiu && (
              <InfoRow
                label="值日星宿"
                tooltip="二十八宿轮流值日"
                value={`${day.bazi.xiu.name}（${day.bazi.xiu.zheng}${day.bazi.xiu.animal}·${day.bazi.xiu.gong}方·${day.bazi.xiu.luck}）`}
                valueColor={day.bazi.xiu.luck === '吉' ? 'var(--zw-green-trad)' : 'var(--zw-red-trad)'}
              />
            )}
          </div>

          <div>
            <div className="text-zw-text-secondary mb-1">宜</div>
            <div className="flex flex-wrap gap-1">
              {day.yi.length === 0 ? (
                <span className="text-zw-text-tertiary">无</span>
              ) : (
                day.yi.map((s) => (
                  <span key={s} className="px-1.5 py-0.5 rounded" style={{ background: 'var(--zw-green-trad-soft)', color: 'var(--zw-green-trad)' }}>
                    {s}
                  </span>
                ))
              )}
            </div>
          </div>

          <div>
            <div className="text-zw-text-secondary mb-1">忌</div>
            <div className="flex flex-wrap gap-1">
              {day.ji.length === 0 ? (
                <span className="text-zw-text-tertiary">无</span>
              ) : (
                day.ji.map((s) => (
                  <span key={s} className="px-1.5 py-0.5 rounded" style={{ background: 'var(--zw-red-trad-soft)', color: 'var(--zw-red-trad)' }}>
                    {s}
                  </span>
                ))
              )}
            </div>
          </div>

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
