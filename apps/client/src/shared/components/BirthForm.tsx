import { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PROVINCES } from '@/shared/data/cities';
import { formToBirthInfo, calcTrueSolarBranch, formatLunarMonth } from '@/shared/utils/ziwei-share';
import { HOUR_BRANCHES, clockToHourBranch } from '@/shared/types/form';
import type { BirthFormState } from '@/shared/types/form';
import { Lunar, LunarYear } from 'lunar-javascript';
import { Picker } from './Picker';
import { clsx } from 'clsx';
import {
  INITIAL_FORM_STATE,
  GENDER_OPTIONS,
  CALENDAR_TYPE_OPTIONS,
  CURRENT_YEAR,
  isValidDate,
  isValidLunarDate,
} from './birth-form-helpers';

const ZODIACS = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];

function getZodiac(year: number): string {
  try {
    return Lunar.fromYmd(year, 1, 1).getYearShengXiao();
  } catch {
    return ZODIACS[(year - 4) % 12];
  }
}

export type { BirthFormState };

interface BirthFormProps {
  onSubmit: (birthInfo: ReturnType<typeof formToBirthInfo>) => void;
  loading?: boolean;
  error?: string | null;
  disabled?: boolean;
}

export function BirthForm({ onSubmit, loading, error, disabled }: BirthFormProps) {
  const [form, setForm] = useState<BirthFormState>(INITIAL_FORM_STATE);
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const cities = useMemo(() => {
    const p = PROVINCES.find((p) => p.name === form.province);
    return p?.cities ?? [];
  }, [form.province]);

  const displayedHourBranch = useMemo(() => {
    if (form.unknownTime) return 0;
    const h = parseInt(form.clockHour) || 0;
    const m = parseInt(form.clockMinute) || 0;
    return form.useTrueSolarTime
      ? calcTrueSolarBranch(h, m, form.longitude)
      : clockToHourBranch(h, m);
  }, [form.clockHour, form.clockMinute, form.longitude, form.useTrueSolarTime, form.unknownTime]);

  const offsetMin = Math.round((form.longitude - 120) * 4);

  const y = parseInt(form.year) || 0;
  const m = parseInt(form.month) || 0;
  const d = parseInt(form.day) || 0;

  const shengXiao = y >= 1900 && y <= CURRENT_YEAR ? getZodiac(y) : '';

  const leapMonth = useMemo(() => {
    if (form.calendarType !== 'lunar' || !y) return 0;
    try {
      return LunarYear.fromYear(y).getLeapMonth();
    } catch {
      return 0;
    }
  }, [form.calendarType, y]);

  const yearOptions = useMemo(() =>
    Array.from({ length: CURRENT_YEAR - 1900 + 1 }, (_, i) => CURRENT_YEAR - i).map((yr) => ({
      value: String(yr), label: String(yr),
    })), []);

  const monthOptions = useMemo(() => {
    const opts: { value: string; label: string }[] = [];
    for (let mo = 1; mo <= 12; mo++) {
      opts.push({ value: String(mo), label: `${mo} 月` });
      if (form.calendarType === 'lunar' && leapMonth === mo) {
        opts.push({ value: String(-mo), label: `闰 ${mo} 月` });
      }
    }
    return opts;
  }, [form.calendarType, leapMonth]);

  const dayOptions = useMemo(() =>
    Array.from({ length: 31 }, (_, i) => i + 1).map((dy) => ({
      value: String(dy), label: `${dy} 日`,
    })), []);

  const hourOptions = useMemo(() =>
    Array.from({ length: 24 }, (_, i) => i).map((h) => ({
      value: String(h), label: `${h.toString().padStart(2, '0')} 时`,
    })), []);

  const minuteOptions = useMemo(() =>
    Array.from({ length: 60 }, (_, i) => i).map((min) => ({
      value: String(min), label: `${min.toString().padStart(2, '0')} 分`,
    })), []);

  const errors = {
    year: !form.year ? '请选择出生年份' : y < 1900 || y > CURRENT_YEAR ? `年份范围：1900–${CURRENT_YEAR}` : '',
    month: !form.month ? '请选择月份' : '',
    day: !form.day ? '请选择日期'
      : form.calendarType === 'lunar'
        ? (form.year && form.month && !isValidLunarDate(y, m, d) ? '该农历日期不存在' : '')
        : (form.year && form.month && !isValidDate(y, m, d) ? `${m}月没有${d}日` : ''),
    province: '',
    city: '',
  };
  const hasError = Object.values(errors).some(Boolean);

  const steps = [
    !!form.year && !!form.month && !!form.day && !errors.year && !errors.month && !errors.day,
    !!form.province && !!form.city,
    form.unknownTime || (!!form.clockHour && !!form.clockMinute),
    true,
  ];

  const showSummary = steps[0] && steps[2] && !hasError;
  const monthLabel = `${formatLunarMonth(m)}月`;
  const summaryText = showSummary
    ? [
      `${form.calendarType === 'lunar' ? '农历' : '公历'} ${y}年${monthLabel}${d}日`,
      form.city || (form.province ? form.province : ''),
      form.unknownTime ? '时辰不详' : `${HOUR_BRANCHES[displayedHourBranch].label}时`,
      form.gender === 'male' ? '男' : '女',
    ].filter(Boolean).join(' · ')
    : '';

  const update = useCallback(<K extends keyof BirthFormState>(key: K, value: BirthFormState[K]) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'province') {
        const p = PROVINCES.find((p) => p.name === value);
        if (p && p.cities.length > 0) {
          next.city = p.cities[0].name;
          next.longitude = p.cities[0].longitude ?? 120;
        } else {
          next.city = '';
          next.longitude = 120;
        }
      }
      if (key === 'city') {
        const p = PROVINCES.find((p) => p.name === next.province);
        const c = p?.cities.find((c) => c.name === value);
        next.longitude = c?.longitude ?? 120;
      }
      if (key === 'calendarType' && parseInt(prev.month) < 0) {
        next.month = String(Math.abs(parseInt(prev.month)));
      }
      if (key === 'year') {
        const newYear = parseInt(next.year);
        if (parseInt(prev.month) < 0 && !Number.isNaN(newYear)) {
          try {
            const newLeap = LunarYear.fromYear(newYear).getLeapMonth();
            if (newLeap !== Math.abs(parseInt(prev.month))) {
              next.month = String(Math.abs(parseInt(prev.month)));
            }
          } catch {
            next.month = String(Math.abs(parseInt(prev.month)));
          }
        }
      }
      return next;
    });
  }, []);

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ year: true, month: true, day: true });
    if (hasError) return;
    const birthInfo = formToBirthInfo(form);
    onSubmit(birthInfo);
  }, [hasError, form, onSubmit]);

  const handleXuAgeChange = (value: string) => {
    update('xuAge', value);
    const age = parseInt(value);
    if (age >= 1 && age <= 200) {
      const birthYear = CURRENT_YEAR - age + 1;
      update('year', String(birthYear));
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`space-y-2.5 transition-opacity ${disabled ? 'opacity-50 pointer-events-none' : ''}`}
    >
      <div className="grid grid-cols-2 gap-1.5">
        <div>
          <label className="text-[0.6875rem] text-zw-text-secondary mb-0.5 block">姓名（可选）</label>
          <input
            type="text"
            placeholder="请输入姓名"
            value={form.name}
            onChange={(e) => update('name', e.target.value)}
            className="w-full rounded border border-zw-border bg-zw-bg-elevated text-zw-text-primary focus:outline-none focus:border-zw-border-focus transition-colors"
            style={{ padding: '0.25rem 0.375rem', fontSize: '0.6875rem', lineHeight: '1.4' }}
          />
        </div>

        <div>
          <label className=" text-[0.6875rem] text-zw-text-secondary mb-0.5 block">性别</label>
          <div className="flex rounded border border-zw-border bg-zw-bg-primary p-0.5">
            {GENDER_OPTIONS.map((g) => (
              <button
                key={g.value}
                type="button"
                onClick={() => update('gender', g.value)}
                className={clsx(
                  'flex-1 py-1 text-[0.6875rem] rounded-sm transition-colors',
                  form.gender === g.value
                    ? 'bg-zw-accent text-zw-accent-text'
                    : 'text-zw-text-secondary hover:bg-zw-bg-secondary',
                )}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className=" text-[0.6875rem] text-zw-text-secondary">
            出生日期（{form.calendarType === 'lunar' ? '农历' : '公历'}）
          </label>
          <div className="flex rounded border border-zw-border bg-zw-bg-primary p-0.5">
            {CALENDAR_TYPE_OPTIONS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => update('calendarType', item.value)}
                className={clsx(
                  'px-1.5 py-0.5 text-[0.6875rem] rounded-sm transition-colors',
                  form.calendarType === item.value
                    ? 'bg-zw-accent text-zw-accent-text'
                    : 'text-zw-text-secondary hover:text-zw-text-primary',
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          <div>
            <input
              type="number"
              inputMode="numeric"
              placeholder="虚岁"
              value={form.xuAge}
              onChange={(e) => handleXuAgeChange(e.target.value)}
              min={1}
              max={200}
              className="w-full rounded border border-zw-border bg-zw-bg-elevated text-zw-text-primary focus:outline-none focus:border-zw-border-focus transition-colors"
              style={{ padding: '4px 6px', fontSize: '0.6875rem', lineHeight: '1.4' }}
            />
          </div>
          <div>
            <Picker
              value={form.year}
              onChange={(v) => { update('year', v); setTouched((t) => ({ ...t, year: true })); }}
              options={yearOptions}
              placeholder="年份"
            />
            <AnimatePresence>
              {touched.year && errors.year && (
                <motion.p
                  initial={{ opacity: 0, y: -4, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: 'auto' }}
                  exit={{ opacity: 0, y: -4, height: 0 }}
                  className=" text-[0.6875rem] mt-0.5 text-zw-danger"
                >
                  {errors.year}
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          <div>
            <Picker
              value={form.month}
              onChange={(v) => { update('month', v); setTouched((t) => ({ ...t, month: true })); }}
              options={monthOptions}
              placeholder="月份"
            />
            <AnimatePresence>
              {touched.month && errors.month && (
                <motion.p
                  initial={{ opacity: 0, y: -4, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: 'auto' }}
                  exit={{ opacity: 0, y: -4, height: 0 }}
                  className=" text-[0.6875rem] mt-0.5 text-zw-danger"
                >
                  {errors.month}
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          <div>
            <Picker
              value={form.day}
              onChange={(v) => { update('day', v); setTouched((t) => ({ ...t, day: true })); }}
              options={dayOptions}
              placeholder="日期"
            />
            <AnimatePresence>
              {touched.day && errors.day && (
                <motion.p
                  initial={{ opacity: 0, y: -4, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: 'auto' }}
                  exit={{ opacity: 0, y: -4, height: 0 }}
                  className=" text-[0.6875rem] mt-0.5 text-zw-danger"
                >
                  {errors.day}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>
        {shengXiao && (
          <p className=" text-[0.6875rem] mt-1 text-zw-gold">
            属相：{shengXiao}
          </p>
        )}
      </div>

      <div>
        <label className=" text-[0.6875rem] text-zw-text-secondary mb-0.5 block">出生地点（用于真太阳时校正）</label>
        <div className="grid grid-cols-2 gap-1.5">
          <Picker
            value={form.province}
            onChange={(v) => update('province', v)}
            options={PROVINCES.map((p) => ({ value: p.name, label: p.name }))}
            placeholder="省份 / 直辖市"
          />
          <Picker
            value={form.city}
            onChange={(v) => update('city', v)}
            options={cities.map((c) => ({ value: c.name, label: c.name }))}
            placeholder={form.province ? '城市' : '先选省份'}
            disabled={!form.province}
          />
        </div>
        <AnimatePresence mode="wait">
          {form.province ? (
            <motion.p
              key="location-info"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className=" text-[0.6875rem] mt-1 text-zw-text-tertiary"
            >
              {form.city || '（请选择城市）'} · 经度 {form.longitude.toFixed(1)}°E · 时差 {offsetMin > 0 ? '+' : ''}{offsetMin} 分钟
            </motion.p>
          ) : (
            <motion.p
              key="location-hint"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className=" text-[0.6875rem] mt-1 text-zw-text-tertiary"
            >
              * 建议填写出生地以自动校正时辰
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      <div>
        <label className=" text-[0.6875rem] text-zw-text-secondary mb-0.5 block">出生时间（北京时间）</label>
        <div
          className="rounded border border-zw-gold/20 bg-zw-bg-elevated p-2 transition-opacity"
          style={{
            opacity: form.unknownTime ? 0.45 : 1,
            pointerEvents: form.unknownTime ? 'none' : 'auto',
          }}
        >
          <div className="grid grid-cols-2 gap-1.5 mb-2">
            <Picker
              value={form.clockHour}
              onChange={(v) => update('clockHour', v)}
              options={hourOptions}
              placeholder="时"
            />
            <Picker
              value={form.clockMinute}
              onChange={(v) => update('clockMinute', v)}
              options={minuteOptions}
              placeholder="分"
            />
          </div>
          <div className="text-center">
            <span className=" text-[0.6875rem] text-zw-text-tertiary">真太阳时 → </span>
            <span className=" text-[0.6875rem] font-semibold text-zw-gold" style={{ letterSpacing: '0.08em' }}>
              {HOUR_BRANCHES[displayedHourBranch].label}时
            </span>
            <span className=" text-[0.6875rem] text-zw-text-tertiary ml-1">
              （{HOUR_BRANCHES[displayedHourBranch].range}）
            </span>
          </div>
        </div>
        <label className="flex items-center gap-1.5 mt-2 cursor-pointer">
          <input
            type="checkbox"
            checked={form.unknownTime}
            onChange={(e) => update('unknownTime', e.target.checked)}
            className="w-3.5 h-3.5 rounded border-zw-border text-zw-accent focus:ring-zw-accent"
          />
          <span className=" text-[0.6875rem] text-zw-text-secondary">
            不知道出生时间，以子时（23:00–01:00）起盘
          </span>
        </label>
      </div>

      <AnimatePresence>
        {showSummary && (
          <motion.div
            initial={{ opacity: 0, y: -8, height: 0, marginBottom: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto', marginBottom: 8 }}
            exit={{ opacity: 0, y: -8, height: 0, marginBottom: 0 }}
            className="rounded border border-zw-info/30 bg-zw-info/5 p-2 flex items-center gap-2"
          >
            <span className=" text-[0.6875rem] text-zw-text-primary">✓</span>
            <span className=" text-[0.6875rem] text-zw-text-primary" style={{ flex: 1 }}>
              {summaryText}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8, height: 0, marginBottom: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto', marginBottom: 8 }}
            exit={{ opacity: 0, y: -8, height: 0, marginBottom: 0 }}
            className="rounded border border-zw-danger/30 bg-zw-danger/5 p-2 flex items-center gap-2"
          >
            <span className=" text-[0.6875rem] text-zw-danger">✕</span>
            <span className=" text-[0.6875rem] text-zw-danger" style={{ flex: 1 }}>
              {error}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="submit"
        disabled={loading}
        className={clsx(
          'w-full py-2 rounded text-sm font-semibold text-zw-accent-text transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
          loading ? 'bg-zw-gold/15' : 'bg-zw-gold',
        )}
      >
        {loading ? '紫微起盘中…' : '立即起盘 · 解命运密码'}
      </button>
    </form>
  );
}
