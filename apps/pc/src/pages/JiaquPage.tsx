/**
 * 嫁娶择日页面（对齐网页端）
 *
 * 命理基准：《钦定协纪辨方书》
 */
import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { Solar, Lunar } from 'lunar-javascript';
import {
  selectJiaquDates, XINGJIA_MONTH_TABLE, isChong, isSanHe, isLiuHe, isHai, isXing, ZHI_XIAO,
} from '@/core/bazi/jiaqu';
import type {
  JiaquInput, JiaquResult, JiaquDayResult, XingJiaMonthType,
} from '@/core/bazi/jiaqu';
import type { BirthInfo } from '@/core/ziwei/types';
import { useJiaquStore } from '@/store/jiaquStore';
import { GenericToolbar } from '@/components/layout/GenericToolbar';
import { HistoryModal } from '@/shared/components/HistoryModal';
import { SettingsModal } from '@/shared/components/SettingsModal';
import { PROVINCES } from '@/core/ziwei/cities';
import { PersonCard } from '@/components/jiaqu/PersonCard';
import type { PersonData } from '@/components/jiaqu/PersonCard';
import type { BirthDate, CalendarType } from '@/components/jiaqu/BirthDateInput';
import { ElderField } from '@/components/jiaqu/ElderField';
import { SiblingTags } from '@/components/jiaqu/SiblingTags';
import { DayDetailModalV2 } from '@/components/jiaqu/DayDetailModal';
import { SectionTitle, Field, WEEKDAY_CN, XINGJIA_COLOR } from '@/components/jiaqu/helpers';
import type { HistoryItem } from '@/shared/components/HistoryModal';

// ===== 常量 =====
const THEME_RED = 'var(--zw-theme-red)';
const JIAQU_LOCK_KEY = 'ziwei-jiaqu-locked';
const JIAQU_STATE_KEY = 'ziwei-jiaqu-state-locked';
const XINGJIA_TYPE_ORDER: XingJiaMonthType[] = ['大利', '小利', '妨翁姑', '妨父母', '妨夫主', '妨女身'];
const DEFAULT_BLOCK_MONTHS: XingJiaMonthType[] = ['妨夫主', '妨女身', '妨翁姑', '妨父母'];

const DEFAULT_FILTERS = {
  blockYangGong: true, blockSanNiang: true, blockSiLiJue: true, blockJieQiDay: true,
  blockZhouTangFatal: true, blockZhouTangElder: true, blockMonthPo: true, blockChongElder: true, blockJiaQuShaJi: true,
};

const DEFAULT_BAZI_FILTERS = {
  blockYinTaiChong: true, blockYangQiChong: true, blockFuXingChong: true, blockTianSiChong: true,
  blockTaiYuanChong: true, blockDayPillarChong: true, blockDayPillarXing: true, blockDayPillarHai: true,
  blockGroomDayMasterKe: true, blockBrideDayMasterKe: true,
};

const BAZI_FILTER_LABELS: ReadonlyArray<[keyof typeof DEFAULT_BAZI_FILTERS, string, string]> = [
  ['blockYinTaiChong', '阴胎冲婚日', 'fatal'],
  ['blockYangQiChong', '阳气冲婚日', 'fatal'],
  ['blockFuXingChong', '夫星受克', 'serious'],
  ['blockTianSiChong', '天嗣受克', 'serious'],
  ['blockTaiYuanChong', '胎元冲婚日', 'serious'],
  ['blockDayPillarChong', '婚日冲新人日柱', 'serious'],
  ['blockDayPillarXing', '婚日刑新娘日柱', 'serious'],
  ['blockDayPillarHai', '婚日害新娘日柱', 'minor'],
  ['blockGroomDayMasterKe', '婚日克新郎日主', 'serious'],
  ['blockBrideDayMasterKe', '婚日克新娘日主', 'serious'],
];

const DEFAULT_PROVINCE = PROVINCES[0]?.name || '';
const DEFAULT_CITY = PROVINCES[0]?.cities[0]?.name || '';

// ===== 类型 =====
interface ElderInfo { birth: BirthDate; }

interface FormState {
  calendarType: CalendarType;
  groom: PersonData;
  bride: PersonData;
  father: ElderInfo;
  mother: ElderInfo;
  brideFather: ElderInfo;
  brideMother: ElderInfo;
  startDate: string;
  days: number;
  blockMonths: XingJiaMonthType[];
  filters: typeof DEFAULT_FILTERS;
  baziFilters: typeof DEFAULT_BAZI_FILTERS;
  groomSiblingZhis: string[];
  brideSiblingZhis: string[];
  useTrueSolarTime: boolean;
}

// ===== 工具 =====
function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function makeDefaultPerson(year: number, month: number, day: number): PersonData {
  return { name: '', birth: { year, month, day }, hour: 0, province: DEFAULT_PROVINCE, city: DEFAULT_CITY };
}

function makeDefaultElder(year: number, month: number, day: number): ElderInfo {
  return { birth: { year, month, day } };
}

const INITIAL_FORM: FormState = {
  calendarType: 'lunar', groom: makeDefaultPerson(1998, 6, 15), bride: makeDefaultPerson(2000, 6, 15),
  father: makeDefaultElder(1968, 6, 15), mother: makeDefaultElder(1970, 6, 15),
  brideFather: makeDefaultElder(1968, 6, 15), brideMother: makeDefaultElder(1970, 6, 15),
  startDate: todayStr(), days: 183, blockMonths: DEFAULT_BLOCK_MONTHS,
  filters: DEFAULT_FILTERS, baziFilters: DEFAULT_BAZI_FILTERS,
  groomSiblingZhis: [], brideSiblingZhis: [], useTrueSolarTime: true,
};

function computeYearGanZhi(calendarType: CalendarType, d: BirthDate): string {
  if (calendarType === 'solar') return Solar.fromYmdHms(d.year, d.month, d.day, 12, 0, 0).getLunar().getYearInGanZhiExact();
  return Lunar.fromYmdHms(d.year, d.month, d.day, 12, 0, 0).getYearInGanZhiExact();
}

function ganZhiToZhi(ganZhi: string): string { return ganZhi.length === 2 ? ganZhi[1] : ''; }

function safeYearZhi(calendarType: CalendarType, d: BirthDate | null): string | undefined {
  if (!d) return undefined;
  try { return ganZhiToZhi(computeYearGanZhi(calendarType, d)); } catch { return undefined; }
}

function safeYearGanZhi(calendarType: CalendarType, d: BirthDate): string {
  try { return computeYearGanZhi(calendarType, d); } catch { return ''; }
}

function getLongitude(province: string, city: string): number | undefined {
  const prov = PROVINCES.find((p) => p.name === province);
  return prov?.cities.find((cc) => cc.name === city)?.longitude;
}

function getChongHai(a: string | undefined, b: string | undefined): { text: string; color: string } {
  if (!a || !b) return { text: '—', color: 'var(--zw-gray-muted)' };
  if (isChong(a, b)) return { text: '六冲（凶）', color: 'var(--zw-red-trad)' };
  if (isHai(a, b)) return { text: '相害（凶）', color: 'var(--zw-red-trad)' };
  if (isXing(a, b)) return { text: '相刑（凶）', color: 'var(--zw-red-trad)' };
  if (isSanHe(a, b)) return { text: '三合（吉）', color: 'var(--zw-green-trad)' };
  if (isLiuHe(a, b)) return { text: '六合（吉）', color: 'var(--zw-green-trad)' };
  return { text: '无冲害', color: 'var(--zw-gray-muted)' };
}

function personToBirthInfo(person: PersonData, calendarType: CalendarType, useTrueSolar: boolean, gender: 'male' | 'female'): BirthInfo {
  const longitude = useTrueSolar ? getLongitude(person.province, person.city) : undefined;
  const base: BirthInfo = {
    year: person.birth.year, month: person.birth.month, day: person.birth.day,
    hour: person.hour, gender, name: person.name, province: person.province,
    city: person.city, longitude, isLateZiShi: person.hour === 12,
  };
  if (calendarType === 'lunar') {
    base.calendarType = 'lunar';
    base.lunarDate = { year: person.birth.year, month: person.birth.month, day: person.birth.day };
  }
  return base;
}

// ===== 主组件 =====
export function JiaquPage() {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [result, setResult] = useState<JiaquResult | null>(null);
  const [computing, setComputing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<JiaquDayResult | null>(null);
  const [archiveName, setArchiveName] = useState('');
  const [computeDots, setComputeDots] = useState(0);

  const [locked, setLocked] = useState(() => {
    try { return localStorage.getItem(JIAQU_LOCK_KEY) === 'true'; } catch { return false; }
  });
  const [showHistory, setShowHistory] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const { records, loadRecords, addRecord, removeRecord } = useJiaquStore();
  const errorRef = useRef<HTMLDivElement>(null);

  // locked 状态持久化
  useEffect(() => {
    try { localStorage.setItem(JIAQU_LOCK_KEY, String(locked)); } catch { /* ignore */ }
  }, [locked]);

  const lockedRef = useRef(locked);
  lockedRef.current = locked;
  const resultRef = useRef(result);
  resultRef.current = result;
  const formRef = useRef(form);
  formRef.current = form;

  // 挂载时：locked 则恢复状态
  useEffect(() => {
    if (lockedRef.current) {
      try {
        const raw = localStorage.getItem(JIAQU_STATE_KEY);
        if (raw) {
          const saved = JSON.parse(raw);
          if (saved.form) setForm(saved.form);
          if (saved.result) setResult(saved.result);
        }
      } catch { /* ignore */ }
    }
  }, []);

  // 卸载时：locked 则保存，否则清除
  useEffect(() => {
    return () => {
      try {
        if (lockedRef.current && resultRef.current) {
          localStorage.setItem(JIAQU_STATE_KEY, JSON.stringify({
            form: formRef.current,
            result: resultRef.current,
          }));
        } else {
          localStorage.removeItem(JIAQU_STATE_KEY);
        }
      } catch { /* ignore */ }
    };
  }, []);

  useEffect(() => { loadRecords().catch(() => { }); }, [loadRecords]);

  useEffect(() => {
    if (error && errorRef.current) errorRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [error]);

  const dotsTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    if (computing) {
      dotsTimer.current = setInterval(() => { setComputeDots((n) => (n + 1) % 4); }, 400);
    } else {
      if (dotsTimer.current) { clearInterval(dotsTimer.current); dotsTimer.current = null; }
      setComputeDots(0);
    }
    return () => { if (dotsTimer.current) clearInterval(dotsTimer.current); };
  }, [computing]);

  const computeLabel = computing ? `推算中${'.'.repeat(computeDots)}` : '开始择日';

  const groomYearGanZhi = useMemo(() => safeYearGanZhi(form.calendarType, form.groom.birth), [form.calendarType, form.groom.birth]);
  const brideYearGanZhi = useMemo(() => safeYearGanZhi(form.calendarType, form.bride.birth), [form.calendarType, form.bride.birth]);
  const groomYearZhi = ganZhiToZhi(groomYearGanZhi);
  const brideYearZhi = ganZhiToZhi(brideYearGanZhi);
  const chongHai = getChongHai(groomYearZhi, brideYearZhi);

  const jiaquTrueSolarMissing = useMemo(() => {
    if (!form.useTrueSolarTime) return false;
    return !getLongitude(form.groom.province, form.groom.city) || !getLongitude(form.bride.province, form.bride.city);
  }, [form.bride.city, form.bride.province, form.groom.city, form.groom.province, form.useTrueSolarTime]);

  const monthGuide = useMemo(() => {
    if (!brideYearZhi) return null;
    return XINGJIA_MONTH_TABLE[brideYearZhi] ?? null;
  }, [brideYearZhi]);

  const handleCompute = useCallback(() => {
    setError(null);
    if (!brideYearGanZhi) { setError('女方出生日期不合法，请检查年月日'); return; }
    if (!groomYearGanZhi) { setError('男方出生日期不合法，请检查年月日'); return; }
    if (form.bride.hour < 0 || form.groom.hour < 0) { setError('男女出生时辰为必填'); return; }
    const [y, m, d] = form.startDate.split('-').map(Number);
    if (!y || !m || !d) { setError('起始日期格式不正确'); return; }
    if (form.days < 1 || form.days > 365) { setError('搜索天数应在 1-365 之间'); return; }

    const bride = personToBirthInfo(form.bride, form.calendarType, form.useTrueSolarTime, 'female');
    const groom = personToBirthInfo(form.groom, form.calendarType, form.useTrueSolarTime, 'male');

    const input: JiaquInput = {
      bride, groom, useTrueSolarTime: form.useTrueSolarTime,
      fatherInLawYearZhi: safeYearZhi(form.calendarType, form.father.birth),
      motherInLawYearZhi: safeYearZhi(form.calendarType, form.mother.birth),
      brideFatherYearZhi: safeYearZhi(form.calendarType, form.brideFather.birth),
      brideMotherYearZhi: safeYearZhi(form.calendarType, form.brideMother.birth),
      groomSiblingZhis: form.groomSiblingZhis, brideSiblingZhis: form.brideSiblingZhis,
      startDate: { year: y, month: m, day: d }, days: form.days,
      blockMonthTypes: form.blockMonths,
      ...form.filters, ...form.baziFilters,
    };

    setComputing(true);
    try {
      const r = selectJiaquDates(input);
      setResult(r);
      useJiaquStore.getState().setCurrentResult(r);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally { setComputing(false); }
  }, [form, brideYearGanZhi, groomYearGanZhi]);

  const handleReset = useCallback(() => {
    setForm(INITIAL_FORM);
    setResult(null);
    setError(null);
    setArchiveName('');
    useJiaquStore.getState().setCurrentResult(null);
  }, []);

  const handleSave = useCallback(async () => {
    if (!result) return;
    const noteData = JSON.stringify({
      calendarType: form.calendarType, groom: form.groom, bride: form.bride,
      father: form.father, mother: form.mother, brideFather: form.brideFather, brideMother: form.brideMother,
      useTrueSolarTime: form.useTrueSolarTime, baziFilters: form.baziFilters,
      groomSiblingZhis: form.groomSiblingZhis, brideSiblingZhis: form.brideSiblingZhis,
    });
    await addRecord(archiveName.trim() || null, result.input, result, noteData);
    setArchiveName('');
  }, [result, archiveName, addRecord, form]);

  const loadArchive = useCallback((id: string) => {
    const r = records.find((rec) => String(rec.id) === id);
    if (!r) return;
    try {
      const res = JSON.parse(r.result) as JiaquResult;
      const inp = JSON.parse(r.input) as JiaquInput;
      setResult(res);

      type NoteData = { calendarType?: CalendarType; groom?: PersonData; bride?: PersonData;
        father?: ElderInfo | BirthDate | null; mother?: ElderInfo | BirthDate | null;
        brideFather?: ElderInfo | BirthDate | null; brideMother?: ElderInfo | BirthDate | null;
        useTrueSolarTime?: boolean; baziFilters?: typeof DEFAULT_BAZI_FILTERS;
        groomSiblingZhis?: string[]; brideSiblingZhis?: string[]; };
      let note: NoteData = {};
      if (r.note) { try { note = JSON.parse(r.note); } catch { } }

      const normalizeElder = (v: ElderInfo | BirthDate | null | undefined): ElderInfo => {
        if (v && typeof v === 'object') {
          if ('year' in v) return { birth: v as BirthDate };
          if ('birth' in v) return { birth: (v as ElderInfo).birth };
        }
        return makeDefaultElder(1968, 6, 15);
      };

      setForm((prev) => ({
        ...prev, calendarType: note.calendarType || 'lunar',
        groom: note.groom || prev.groom, bride: note.bride || prev.bride,
        father: normalizeElder(note.father), mother: normalizeElder(note.mother),
        brideFather: normalizeElder(note.brideFather), brideMother: normalizeElder(note.brideMother),
        groomSiblingZhis: note.groomSiblingZhis ?? [], brideSiblingZhis: note.brideSiblingZhis ?? [],
        startDate: `${inp.startDate.year}-${String(inp.startDate.month).padStart(2, '0')}-${String(inp.startDate.day).padStart(2, '0')}`,
        days: inp.days, blockMonths: inp.blockMonthTypes || DEFAULT_BLOCK_MONTHS,
        filters: {
          blockYangGong: inp.blockYangGong ?? true, blockSanNiang: inp.blockSanNiang ?? true,
          blockSiLiJue: inp.blockSiLiJue ?? true, blockJieQiDay: inp.blockJieQiDay ?? true,
          blockZhouTangFatal: inp.blockZhouTangFatal ?? true, blockZhouTangElder: inp.blockZhouTangElder ?? true,
          blockMonthPo: inp.blockMonthPo ?? true, blockChongElder: inp.blockChongElder ?? true,
          blockJiaQuShaJi: inp.blockJiaQuShaJi ?? true,
        },
        baziFilters: note.baziFilters || {
          blockYinTaiChong: inp.blockYinTaiChong ?? true, blockYangQiChong: inp.blockYangQiChong ?? true,
          blockFuXingChong: inp.blockFuXingChong ?? true, blockTianSiChong: inp.blockTianSiChong ?? true,
          blockTaiYuanChong: inp.blockTaiYuanChong ?? true, blockDayPillarChong: inp.blockDayPillarChong ?? true,
          blockDayPillarXing: inp.blockDayPillarXing ?? true, blockDayPillarHai: inp.blockDayPillarHai ?? true,
          blockGroomDayMasterKe: inp.blockGroomDayMasterKe ?? true, blockBrideDayMasterKe: inp.blockBrideDayMasterKe ?? true,
        },
        useTrueSolarTime: note.useTrueSolarTime ?? inp.useTrueSolarTime ?? true,
      }));
      useJiaquStore.getState().setCurrentResult(res);
      setShowHistory(false);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  }, [records, removeRecord]);

  const historyItems: HistoryItem[] = useMemo(() => records.map((r) => ({
    id: String(r.id),
    title: r.name || `存档 #${r.id}`,
    subtitle: r.created_at.slice(0, 10),
    date: new Date(r.created_at).toLocaleString(),
  })), [records]);

  const recommended = result?.recommended ?? [];
  const blockedCount = (result?.days ?? []).filter((d) => !d.passed).length;

  return (
    <GenericToolbar
      title="嫁娶择日"
      locked={locked}
      onHistory={() => setShowHistory(true)}
      onSave={handleSave}
      saveDisabled={!result}
      onReset={handleReset}
      onLockToggle={() => setLocked((v) => !v)}
      onSettings={() => setShowSettings(true)}
    >
      <div className="h-full min-h-0 overflow-y-auto space-y-3">
        {/* 历法切换 + 真太阳时 */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <span className="text-xs text-zw-text-secondary">历法</span>
            {(['lunar', 'solar'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setForm({ ...form, calendarType: t })}
                disabled={locked}
                className={[
                  'px-2.5 py-1 text-xs rounded transition-colors disabled:opacity-50',
                  form.calendarType === t ? 'text-white' : 'text-zw-text-secondary border border-zw-border hover:bg-zw-bg-tertiary',
                ].join(' ')}
                style={form.calendarType === t ? { background: THEME_RED } : undefined}
              >
                {t === 'lunar' ? '农历' : '公历'}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-1.5 text-xs cursor-pointer text-zw-text-secondary">
            <input
              type="checkbox"
              checked={form.useTrueSolarTime}
              disabled={locked}
              onChange={(e) => setForm({ ...form, useTrueSolarTime: e.target.checked })}
              className="accent-[var(--zw-theme-red)]"
            />
            真太阳时校正
            <span className="text-zw-text-tertiary ml-0.5 cursor-help" title="按出生地经度校正时辰">ⓘ</span>
            {jiaquTrueSolarMissing && <span className="text-[var(--zw-orange-trad)] ml-1">（经度数据缺失，未校正）</span>}
          </label>
        </div>

        {/* 错误提示 */}
        {error && (
          <div ref={errorRef} className="px-3 py-2 rounded bg-[var(--zw-red-trad)]/10 border border-[var(--zw-red-trad)]/30 flex items-center justify-between">
            <span className="text-xs text-[var(--zw-red-trad)]">{error}</span>
            <button onClick={() => setError(null)} className="text-[var(--zw-red-trad)] hover:opacity-70 text-sm ml-3">×</button>
          </div>
        )}

        {/* 男女两栏 PersonCard */}
        <div className="grid grid-cols-2 gap-3">
          <PersonCard
            title="男方信息"
            person={form.groom}
            onChange={(p) => setForm({ ...form, groom: p })}
            calendarType={form.calendarType}
            yearGanZhi={groomYearGanZhi}
            shengXiao={ZHI_XIAO[groomYearZhi] ?? ''}
            chongHai={chongHai}
            baziChart={result?.groomChart}
            gender="male"
          >
            <div className="mt-2 pt-2 border-t border-zw-border">
              <div className="grid grid-cols-2 gap-2">
                <ElderField label="翁" value={form.father.birth} onChange={(v) => setForm({ ...form, father: { birth: v } })} calendarType={form.calendarType} />
                <ElderField label="姑" value={form.mother.birth} onChange={(v) => setForm({ ...form, mother: { birth: v } })} calendarType={form.calendarType} />
              </div>
            </div>
            <SiblingTags zhis={form.groomSiblingZhis} onChange={(zhis) => setForm({ ...form, groomSiblingZhis: zhis })} color="var(--zw-tan)" />
          </PersonCard>
          <PersonCard
            title="女方信息"
            person={form.bride}
            onChange={(p) => setForm({ ...form, bride: p })}
            calendarType={form.calendarType}
            yearGanZhi={brideYearGanZhi}
            shengXiao={ZHI_XIAO[brideYearZhi] ?? ''}
            chongHai={chongHai}
            baziChart={result?.brideChart}
            gender="female"
            xingJiaGuide={brideYearZhi ? XINGJIA_MONTH_TABLE[brideYearZhi] : undefined}
          >
            <div className="mt-2 pt-2 border-t border-zw-border">
              <div className="grid grid-cols-2 gap-2">
                <ElderField label="岳父" value={form.brideFather.birth} onChange={(v) => setForm({ ...form, brideFather: { birth: v } })} calendarType={form.calendarType} />
                <ElderField label="岳母" value={form.brideMother.birth} onChange={(v) => setForm({ ...form, brideMother: { birth: v } })} calendarType={form.calendarType} />
              </div>
            </div>
            <SiblingTags zhis={form.brideSiblingZhis} onChange={(zhis) => setForm({ ...form, brideSiblingZhis: zhis })} color="var(--zw-red-trad)" />
          </PersonCard>
        </div>

        {/* 择日参数 */}
        <section className="bg-zw-bg-primary rounded border border-zw-border p-3">
          <div className="space-y-2.5">
            <div className="grid grid-cols-3 gap-3">
              {/* 行嫁妨月 */}
              <div>
                <div className="text-xs font-medium text-zw-text-primary mb-1.5">行嫁妨月</div>
                <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                  {XINGJIA_TYPE_ORDER.map((t) => (
                    <label key={t} className="flex items-center gap-1.5 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.blockMonths.includes(t)}
                        onChange={(e) => {
                          const next = e.target.checked ? [...form.blockMonths, t] : form.blockMonths.filter((x) => x !== t);
                          setForm({ ...form, blockMonths: next });
                        }}
                        className="accent-[var(--zw-theme-red)]"
                      />
                      <span style={{ color: XINGJIA_COLOR[t] }}>{t}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* 通书避忌 */}
              <div>
                <div className="text-xs font-medium text-zw-text-primary mb-1.5">通书避忌</div>
                <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                  {([
                    ['blockYangGong', '杨公忌日'], ['blockSanNiang', '三娘煞日'], ['blockSiLiJue', '四离四绝'],
                    ['blockJieQiDay', '节气正日'], ['blockZhouTangFatal', '周堂夫妇位'], ['blockZhouTangElder', '周堂翁姑位'],
                    ['blockMonthPo', '月破日'], ['blockChongElder', '冲父母属相'], ['blockJiaQuShaJi', '嫁娶煞忌长辈属相'],
                  ] as const).map(([key, label]) => (
                    <label key={key} className="flex items-center gap-1.5 text-xs cursor-pointer">
                      <input type="checkbox" checked={form.filters[key]} onChange={(e) => setForm({ ...form, filters: { ...form.filters, [key]: e.target.checked } })} className="accent-[var(--zw-theme-red)]" />
                      <span className="text-zw-text-secondary">{label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* 四柱合参 */}
              <div>
                <div className="text-xs font-medium text-zw-text-primary mb-1.5">四柱合参</div>
                <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                  {BAZI_FILTER_LABELS.map(([key, label, sev]) => (
                    <label key={key} className="flex items-center gap-1.5 text-xs cursor-pointer">
                      <input type="checkbox" checked={form.baziFilters[key]} onChange={(e) => setForm({ ...form, baziFilters: { ...form.baziFilters, [key]: e.target.checked } })} className="accent-[var(--zw-theme-red)]" />
                      <span style={{ color: sev === 'fatal' ? 'var(--zw-red-trad)' : sev === 'serious' ? 'var(--zw-orange-trad)' : 'var(--zw-gray-muted)' }}>{label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* 择日范围 + 按钮 */}
            <div className="flex items-end gap-3">
              <div className="flex-1">
                <Field label="择日起始日期">
                  <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="w-full px-2 py-1.5 text-sm bg-zw-bg-secondary border border-zw-border rounded text-zw-text-primary focus:outline-none focus:border-zw-gold" />
                </Field>
              </div>
              <div className="w-28">
                <Field label="搜索范围">
                  <select value={form.days} onChange={(e) => setForm({ ...form, days: Number(e.target.value) })} className="w-full px-2 py-1.5 text-sm bg-zw-bg-secondary border border-zw-border rounded text-zw-text-primary focus:outline-none focus:border-zw-gold">
                    <option value={183}>半年</option>
                    <option value={365}>一年</option>
                  </select>
                </Field>
              </div>
              <button
                onClick={handleCompute}
                disabled={computing || locked}
                className="px-6 py-1.5 text-sm font-medium rounded text-white transition-colors disabled:opacity-50 whitespace-nowrap"
                style={{ background: THEME_RED }}
              >
                {computeLabel}
              </button>
            </div>
          </div>
        </section>

        {/* 行嫁月份速查 + 存档 */}
        <div className="grid grid-cols-3 gap-3">
          {monthGuide && (
            <section className="bg-zw-bg-primary rounded border border-zw-border p-3">
              <SectionTitle>女命行嫁月份速查（年支：{brideYearZhi}）</SectionTitle>
              <div className="mt-2 space-y-1">
                {XINGJIA_TYPE_ORDER.map((t) => (
                  <div key={t} className="flex items-center justify-between text-xs py-0.5">
                    <span style={{ color: XINGJIA_COLOR[t] }}>{t}</span>
                    <span className="text-zw-text-secondary">{monthGuide[t].map((m) => `${m}月`).join('、')}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="col-span-2 bg-zw-bg-primary rounded border border-zw-border p-3">
            <SectionTitle>存档管理</SectionTitle>
            {result && (
              <div className="flex gap-1.5 mt-2 mb-2">
                <input type="text" placeholder="存档名称（可选）" value={archiveName} onChange={(e) => setArchiveName(e.target.value)} className="flex-1 px-2 py-1.5 text-xs bg-zw-bg-secondary border border-zw-border rounded text-zw-text-primary focus:outline-none focus:border-zw-gold" />
                <button onClick={handleSave} disabled={locked} className="px-3 py-1.5 text-xs rounded border border-zw-border text-zw-text-primary hover:bg-zw-bg-tertiary disabled:opacity-50">保存</button>
              </div>
            )}
            <div className="mt-1 space-y-1 max-h-32 overflow-y-auto">
              {records.length === 0 ? (
                <div className="text-xs text-zw-text-tertiary py-2 text-center">暂无存档</div>
              ) : (
                records.map((r) => (
                  <div key={r.id} className="flex items-center gap-1.5 px-2 py-1.5 rounded bg-zw-bg-secondary hover:bg-zw-bg-tertiary group">
                    <button onClick={() => loadArchive(String(r.id))} className="flex-1 text-left text-xs text-zw-text-primary truncate" title={r.name || `存档 ${r.id}`}>
                      {r.name || `存档 #${r.id}`}
                      <span className="text-zw-text-tertiary ml-1.5">{r.created_at.slice(0, 10)}</span>
                    </button>
                    <button onClick={() => removeRecord(r.id)} className="opacity-0 group-hover:opacity-100 text-zw-text-tertiary hover:text-[var(--zw-red-trad)] transition-opacity" title="删除">
                      <span className="text-sm">×</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* 吉日结果列表 */}
        <section className="bg-zw-bg-primary rounded border border-zw-border">
          <div className="px-3 py-2 border-b border-zw-border flex items-center justify-between">
            <SectionTitle>吉日结果</SectionTitle>
            {result && (
              <div className="text-xs text-zw-text-secondary">
                可用 <span className="text-[var(--zw-green-trad)] font-medium">{recommended.length}</span> 日 ·
                不可用 <span className="text-[var(--zw-red-trad)] font-medium">{blockedCount}</span> 日 ·
                共 {result.days.length} 日
              </div>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto">
            {!result && !computing && (
              <div className="h-32 flex items-center justify-center text-sm text-zw-text-tertiary">填写新人信息后点击「开始择日」</div>
            )}
            {computing && (
              <div className="h-32 flex items-center justify-center text-sm text-zw-text-tertiary">{computeLabel}</div>
            )}
            {result && recommended.length === 0 && !computing && (
              <div className="h-32 flex items-center justify-center text-sm text-[var(--zw-orange-trad)]">所选范围内无可用吉日，请放宽妨月过滤或扩大搜索天数</div>
            )}
            {result && recommended.length > 0 && (
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-zw-bg-secondary text-zw-text-secondary">
                  <tr>
                    <th className="text-left px-2 py-1.5 font-normal">公历</th>
                    <th className="text-left px-2 py-1.5 font-normal">农历</th>
                    <th className="text-left px-2 py-1.5 font-normal">日柱</th>
                    <th className="text-left px-2 py-1.5 font-normal">行嫁</th>
                    <th className="text-left px-2 py-1.5 font-normal">黄黑道</th>
                    <th className="text-left px-2 py-1.5 font-normal">周堂</th>
                    <th className="text-left px-2 py-1.5 font-normal">星宿</th>
                    <th className="text-left px-2 py-1.5 font-normal">红鸾天喜</th>
                    <th className="text-left px-2 py-1.5 font-normal">吉时</th>
                    <th className="text-left px-2 py-1.5 font-normal text-[10px]">娶亲送亲</th>
                  </tr>
                </thead>
                <tbody>
                  {recommended.map((d) => (
                    <tr key={`${d.solar.year}-${d.solar.month}-${d.solar.day}`} onClick={() => setSelectedDay(d)} className="border-t border-zw-border cursor-pointer hover:bg-zw-bg-tertiary">
                      <td className="px-2 py-1.5 text-zw-text-primary">{d.solar.month}/{d.solar.day}<span className="text-zw-text-tertiary ml-1">周{WEEKDAY_CN[d.solar.weekday]}</span></td>
                      <td className="px-2 py-1.5 text-zw-text-secondary">{d.lunarText}</td>
                      <td className="px-2 py-1.5 text-zw-text-primary">{d.dayGanZhi}</td>
                      <td className="px-2 py-1.5" style={{ color: XINGJIA_COLOR[d.xingJiaType] }}>{d.xingJiaType}</td>
                      <td className="px-2 py-1.5 text-zw-text-secondary">{d.tianShenType}</td>
                      <td className="px-2 py-1.5 text-zw-text-secondary">{d.zhouTang}</td>
                      <td className="px-2 py-1.5">
                        {d.bazi?.xiu ? (
                          <span style={{ color: d.bazi.xiu.luck === '吉' ? 'var(--zw-green-trad)' : 'var(--zw-red-trad)' }}>{d.bazi.xiu.name}</span>
                        ) : <span className="text-zw-text-tertiary">—</span>}
                      </td>
                      <td className="px-2 py-1.5 text-zw-text-secondary">
                        {d.hongLuan && <span className="text-[var(--zw-green-trad)]">红鸾</span>}
                        {d.hongLuan && d.tianXi && ' '}
                        {d.tianXi && <span className="text-[var(--zw-green-trad)]">天喜</span>}
                        {!d.hongLuan && !d.tianXi && <span className="text-zw-text-tertiary">—</span>}
                      </td>
                      <td className="px-2 py-1.5 text-[10px]">
                        {d.bazi?.hours ? (() => {
                          const jie = d.bazi.hours.filter(h => h.forJieQin).length;
                          const jiao = d.bazi.hours.filter(h => h.forShangXiaJiao).length;
                          const tang = d.bazi.hours.filter(h => h.forBaiTang).length;
                          if (jie + jiao + tang === 0) return <span className="text-zw-text-tertiary">—</span>;
                          const parts = [];
                          if (tang > 0) parts.push(<span key="t" className="text-[var(--zw-green-trad)]">拜{tang}</span>);
                          if (jie > 0) parts.push(<span key="j" className="text-zw-text-secondary">接{jie}</span>);
                          if (jiao > jie) parts.push(<span key="s" className="text-zw-text-secondary">轿{jiao}</span>);
                          return <>{parts.reduce((prev, curr) => <>{prev} {curr}</>)}</>;
                        })() : <span className="text-zw-text-tertiary">—</span>}
                      </td>
                      <td className="px-2 py-1.5 text-[10px]">
                        {d.bazi?.qinSongShen && (
                          <>
                            <span className="text-[var(--zw-green-trad)]">宜</span>
                            <span className="text-zw-text-primary"> {d.bazi.qinSongShen.yi.join('')}</span>
                            <span className="text-[var(--zw-red-trad)] ml-1">忌</span>
                            <span className="text-[var(--zw-red-trad)]"> {d.bazi.qinSongShen.ji.join('')}</span>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>

      {/* 单日详情弹窗 */}
      {selectedDay && result && (
        <DayDetailModalV2
          day={selectedDay}
          brideChart={result.brideChart}
          groomChart={result.groomChart}
          onClose={() => setSelectedDay(null)}
        />
      )}

      {/* 历史存档弹窗 */}
      {showHistory && (
        <HistoryModal
          title="嫁娶择日历史"
          items={historyItems}
          onLoad={loadArchive}
          onDelete={(id) => removeRecord(Number(id))}
          onClose={() => setShowHistory(false)}
        />
      )}

      {/* 设置弹窗 */}
      {showSettings && (
        <SettingsModal title="嫁娶择日设置" onClose={() => setShowSettings(false)}>
          <p className="text-xs text-zw-text-secondary">当前版本设置项预留，后续可配置：默认历法、真太阳时开关、妨月过滤默认值等。</p>
        </SettingsModal>
      )}
    </GenericToolbar>
  );
}
