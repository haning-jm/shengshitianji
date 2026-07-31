/**
 * 嫁娶择日 - 新人信息卡片
 *
 * 包含姓名/出生地/生日/时辰/八字展示/父母信息/兄弟姊妹插槽。
 */
import { useMemo } from 'react';
import type { ReactNode } from 'react';
import { PROVINCES } from '@/core/ziwei/cities';
import { GAN_WUXING } from '@/core/bazi/constants';
import type { BaziChart } from '@/core/bazi/types';
import type { XingJiaMonthType } from '@/core/bazi/jiaqu';
import { BirthDateInput } from './BirthDateInput';
import type { BirthDate, CalendarType } from './BirthDateInput';
import { SectionTitle, Field } from './helpers';

const HOUR_BRANCHES: { value: number; label: string }[] = [
  { value: 0, label: '子' },
  { value: 1, label: '丑' },
  { value: 2, label: '寅' },
  { value: 3, label: '卯' },
  { value: 4, label: '辰' },
  { value: 5, label: '巳' },
  { value: 6, label: '午' },
  { value: 7, label: '未' },
  { value: 8, label: '申' },
  { value: 9, label: '酉' },
  { value: 10, label: '戌' },
  { value: 11, label: '亥' },
  { value: 12, label: '晚子' },
];

export interface PersonData {
  name: string;
  birth: BirthDate;
  hour: number;
  province: string;
  city: string;
}

export function PersonCard({
  title, person, onChange, calendarType, yearGanZhi, shengXiao, chongHai,
  baziChart, gender, xingJiaGuide, children, centered,
}: {
  title: string;
  person: PersonData;
  onChange: (p: PersonData) => void;
  calendarType: CalendarType;
  yearGanZhi: string;
  shengXiao: string;
  chongHai: { text: string; color: string };
  baziChart?: BaziChart;
  gender: 'male' | 'female';
  xingJiaGuide?: Record<XingJiaMonthType, number[]>;
  children?: ReactNode;
  centered?: boolean;
}) {
  const centerClass = centered ? ' text-center' : '';
  const cities = useMemo(() => {
    const prov = PROVINCES.find((p) => p.name === person.province);
    return prov ? prov.cities.map((c) => c.name) : [];
  }, [person.province]);

  return (
    <section className="bg-zw-bg-primary rounded-md border border-zw-border p-3">
      {title && (
        <div className="flex items-center justify-between mb-2.5">
          <SectionTitle>{title}</SectionTitle>
        </div>
      )}

      <div className="space-y-2">
        {/* 姓名 + 出生地 同行 */}
        <div className="grid grid-cols-2 gap-2">
          <Field label="姓名">
            <input
              type="text"
              value={person.name}
              onChange={(e) => onChange({ ...person, name: e.target.value })}
              placeholder="请输入姓名"
              className={`w-full px-2 py-1.5 text-sm bg-zw-bg-secondary border border-zw-border rounded text-zw-text-primary focus:outline-none focus:border-zw-gold${centerClass}`}
            />
          </Field>
          <Field label="出生地">
            <div className="flex gap-1">
              <select
                value={person.province}
                onChange={(e) => {
                  const provName = e.target.value;
                  const prov = PROVINCES.find((p) => p.name === provName);
                  const firstCity = prov?.cities[0]?.name ?? '';
                  onChange({ ...person, province: provName, city: firstCity });
                }}
                className={`flex-1 px-1.5 py-1.5 text-xs bg-zw-bg-secondary border border-zw-border rounded text-zw-text-primary focus:outline-none focus:border-zw-gold${centerClass}`}
              >
                {PROVINCES.map((p) => p.name).map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
              <select
                value={person.city}
                onChange={(e) => onChange({ ...person, city: e.target.value })}
                className={`flex-1 px-1.5 py-1.5 text-xs bg-zw-bg-secondary border border-zw-border rounded text-zw-text-primary focus:outline-none focus:border-zw-gold${centerClass}`}
              >
                {cities.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </Field>
        </div>

        {/* 生日 + 时辰 同行 */}
        <Field label={calendarType === 'solar' ? '公历生日' : '农历生日'} required>
          <div className="grid grid-cols-2 gap-2">
            <BirthDateInput
              value={person.birth}
              onChange={(v) => onChange({ ...person, birth: v })}
              calendarType={calendarType}
              showAge
              centered={centered}
            />
            <select
              value={person.hour}
              onChange={(e) => onChange({ ...person, hour: Number(e.target.value) })}
              className="w-full px-2 py-1.5 text-sm bg-zw-bg-secondary border border-zw-border rounded text-zw-text-primary focus:outline-none focus:border-zw-gold"
            >
              {HOUR_BRANCHES.map((h) => (
                <option key={h.value} value={h.value}>{h.label}时</option>
              ))}
            </select>
          </div>
        </Field>

        {/* 八字四柱展示 */}
        {baziChart ? (
          <div className="px-2 py-1.5 bg-zw-bg-secondary rounded text-[10px] overflow-x-auto whitespace-nowrap leading-relaxed">
            <span className="text-zw-text-tertiary" title="四柱八字：年柱·月柱·日柱·时柱，依出生年月日时推算">八字</span>
            <span className="text-zw-text-primary ml-1">
              年柱 {baziChart.pillars.year.ganZhi} 月柱 {baziChart.pillars.month.ganZhi} 日柱 {baziChart.pillars.day.ganZhi} 时柱 {baziChart.pillars.time.ganZhi}
            </span>
            <span className="text-zw-text-tertiary ml-3" title="日柱天干，代表命主自身五行属性">日主</span>
            <span className="text-zw-text-primary"> {baziChart.dayMaster}{GAN_WUXING[baziChart.dayMaster]}</span>
            {gender === 'female' && xingJiaGuide && (
              <>
                <span className="text-zw-text-tertiary ml-4" title="大利月：女命行嫁最吉之月，利夫旺子，百无禁忌">大利月</span>
                <span style={{ color: 'var(--zw-green-trad)' }}> {xingJiaGuide['大利'].map((m: number) => `${m}月`).join('·')}</span>
                <span className="text-zw-text-tertiary ml-2" title="小利月：女命行嫁次吉之月，可用但次于大利月">小利月</span>
                <span style={{ color: 'var(--zw-green-trad)' }}> {xingJiaGuide['小利'].map((m: number) => `${m}月`).join('·')}</span>
              </>
            )}
            <span className="text-zw-text-tertiary ml-4" title="生肖属相，依出生年地支推算">属相：</span>
            <span className="text-zw-text-primary">{shengXiao || '—'}</span>
            {chongHai?.text && chongHai.text !== '—' && (
              <>
                <span className="text-zw-text-tertiary ml-4" title="新人双方属相冲合关系，六冲/相害为凶，三合/六合为吉">本命</span>
                <span style={{ color: chongHai.color, fontWeight: 600 }}> {chongHai.text}</span>
              </>
            )}
          </div>
        ) : (
          <div className="px-2 py-1.5 bg-zw-bg-secondary rounded text-[10px] overflow-x-auto whitespace-nowrap leading-relaxed">
            {yearGanZhi && (
              <>
                <span className="text-zw-text-tertiary">年柱</span>
                <span className="text-zw-text-primary ml-1">{yearGanZhi}</span>
              </>
            )}
            <span className="text-zw-text-tertiary ml-4" title="生肖属相，依出生年地支推算">属相：</span>
            <span className="text-zw-text-primary">{shengXiao || '—'}</span>
            {chongHai?.text && chongHai.text !== '—' && (
              <>
                <span className="text-zw-text-tertiary ml-4" title="新人双方属相冲合关系，六冲/相害为凶，三合/六合为吉">本命</span>
                <span style={{ color: chongHai.color, fontWeight: 600 }}> {chongHai.text}</span>
              </>
            )}
          </div>
        )}

        {/* 父母 + 兄弟姊妹插槽 */}
        {children}
      </div>
    </section>
  );
}