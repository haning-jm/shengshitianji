/**
 * 嫁娶择日页面（移动端适配版）
 *
 * 独立于五流派，按传统嫁娶择日方式实现。
 * 命理基准：《钦定协纪辨方书》
 */
import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  selectJiaquDates, XINGJIA_MONTH_TABLE,
} from '@/jiaqu/core';
import { ZHI_XIAO } from '@/shared/bazi/relations';
import type {
  JiaquInput, JiaquResult, JiaquDayResult, XingJiaMonthType,
} from '@/jiaqu/core';
import type { CalendarType } from '@/shared/components/jiaqu-hehun/BirthDateInput';
import type { PersonData } from '@/shared/components/jiaqu-hehun/PersonCard';
import { TrashIcon } from '@/shared/components/icons';
import { PersonCard } from '@/shared/components/jiaqu-hehun/PersonCard';
import { ElderField } from '@/jiaqu/components/ElderField';
import { SiblingTags } from '@/jiaqu/components/SiblingTags';
import { DayDetailModal } from '@/jiaqu/components/DayDetailModal';
import { SectionTitle, Field, WEEKDAY_CN, XINGJIA_COLOR } from '@/jiaqu/components/helpers';
import { Picker } from '@/shared/components/Picker';
import { PageToolbar } from '@/shared/components/PageToolbar';
import { HistoryModal } from '@/shared/components/HistoryModal';
import { SettingsModal } from '@/shared/components/SettingsModal';
import { toast } from '@/shared/components/toast';
import {
  THEME_RED,
  makeDefaultPerson,
  makeDefaultElder,
  ganZhiToZhi,
  safeYearGanZhi,
  safeYearZhi,
  getChongHai,
  getLongitude,
  personToBirthInfo,
  loadLocalRecords,
  saveLocalRecords,
  JIAQU_RECORDS_KEY,
  todayStr,
  type ElderInfo,
  type ArchiveRecord,
} from '@/shared/components/jiaqu-hehun/shared';
import { formatDate } from '@/shared/utils/date';

const XINGJIA_TYPE_ORDER: XingJiaMonthType[] = ['大利', '小利', '妨翁姑', '妨父母', '妨夫主', '妨女身'];

const DEFAULT_BLOCK_MONTHS: XingJiaMonthType[] = ['妨夫主', '妨女身', '妨翁姑', '妨父母'];

const DEFAULT_FILTERS = {
  blockYangGong: true,
  blockSanNiang: true,
  blockSiLiJue: true,
  blockJieQiDay: true,
  blockZhouTangFatal: true,
  blockZhouTangElder: true,
  blockMonthPo: true,
  blockChongElder: true,
  blockJiaQuShaJi: true,
};

const DEFAULT_BAZI_FILTERS = {
  blockYinTaiChong: true,
  blockYangQiChong: true,
  blockFuXingChong: true,
  blockTianSiChong: true,
  blockTaiYuanChong: true,
  blockDayPillarChong: true,
  blockDayPillarXing: true,
  blockDayPillarHai: true,
  blockGroomDayMasterKe: true,
  blockBrideDayMasterKe: true,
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

const INITIAL_FORM: FormState = {
  calendarType: 'lunar',
  groom: makeDefaultPerson(1998, 6, 15),
  bride: makeDefaultPerson(2000, 6, 15),
  father: makeDefaultElder(1968, 6, 15),
  mother: makeDefaultElder(1970, 6, 15),
  brideFather: makeDefaultElder(1968, 6, 15),
  brideMother: makeDefaultElder(1970, 6, 15),
  startDate: todayStr(),
  days: 183,
  blockMonths: DEFAULT_BLOCK_MONTHS,
  filters: DEFAULT_FILTERS,
  baziFilters: DEFAULT_BAZI_FILTERS,
  groomSiblingZhis: [],
  brideSiblingZhis: [],
  useTrueSolarTime: true,
};

const JIAQU_LOCK_KEY = 'ziwei-jiaqu-locked';
const JIAQU_STATE_KEY = 'ziwei-jiaqu-state-locked';

function loadJiaquLockedState(): { form: FormState; result: JiaquResult | null } | null {
  try {
    const isLocked = localStorage.getItem(JIAQU_LOCK_KEY) === 'true';
    if (!isLocked) return null;
    const raw = localStorage.getItem(JIAQU_STATE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    return { form: saved.form || INITIAL_FORM, result: saved.result || null };
  } catch { return null; }
}

export function JiaQuPage() {
  const [form, setForm] = useState<FormState>(() => loadJiaquLockedState()?.form ?? INITIAL_FORM);
  const [result, setResult] = useState<JiaquResult | null>(() => loadJiaquLockedState()?.result ?? null);
  const [computing, setComputing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<JiaquDayResult | null>(null);
  const [archiveName, setArchiveName] = useState('');
  const [computeDots, setComputeDots] = useState(0);

  const [records, setRecords] = useState<ArchiveRecord[]>(() => loadLocalRecords(JIAQU_RECORDS_KEY));
  const [locked, setLocked] = useState(() => {
    try { return localStorage.getItem(JIAQU_LOCK_KEY) === 'true'; } catch { return false; }
  });
  const [showSettings, setShowSettings] = useState(false);

  // locked 状态持久化
  useEffect(() => {
    try { localStorage.setItem(JIAQU_LOCK_KEY, String(locked)); } catch { /* ignore */ }
  }, [locked]);

  // 用 ref 跟踪最新值，供卸载时读取
  const lockedRef = useRef(locked);
  lockedRef.current = locked;
  const formRef = useRef(form);
  formRef.current = form;
  const resultRef = useRef(result);
  resultRef.current = result;

  // 卸载时：locked 则保存，否则清除
  useEffect(() => {
    return () => {
      try {
        if (lockedRef.current) {
          localStorage.setItem(JIAQU_STATE_KEY, JSON.stringify({
            form: formRef.current,
            result: resultRef.current,
          }));
        } else {
          localStorage.removeItem(JIAQU_STATE_KEY);
        }
      } catch { /* ignore */ }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const errorRef = useRef<HTMLDivElement>(null);
  const resultScrollRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (error && errorRef.current) errorRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [error]);

  useEffect(() => {
    if (result && resultScrollRef.current) {
      resultScrollRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [result]);

  const dotsTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    if (computing) {
      dotsTimer.current = setInterval(() => {
        setComputeDots((n) => (n + 1) % 4);
      }, 400);
    } else {
      if (dotsTimer.current) { clearInterval(dotsTimer.current); dotsTimer.current = null; }
      setComputeDots(0);
    }
    return () => {
      if (dotsTimer.current) clearInterval(dotsTimer.current);
    };
  }, [computing]);

  const computeLabel = computing ? `推算中${'.'.repeat(computeDots)}` : '开始择日';

  const groomYearGanZhi = useMemo(
    () => safeYearGanZhi(form.calendarType, form.groom.birth),
    [form.calendarType, form.groom.birth],
  );
  const brideYearGanZhi = useMemo(
    () => safeYearGanZhi(form.calendarType, form.bride.birth),
    [form.calendarType, form.bride.birth],
  );

  const groomYearZhi = ganZhiToZhi(groomYearGanZhi);
  const brideYearZhi = ganZhiToZhi(brideYearGanZhi);

  const chongHai = getChongHai(groomYearZhi, brideYearZhi);

  const trueSolarMissing = useMemo(() => {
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
    if (form.bride.hour < 0 || form.groom.hour < 0) {
      setError('男女出生时辰为必填（八字正统需完整四柱）'); return;
    }
    const [y, m, d] = form.startDate.split('-').map(Number);
    if (!y || !m || !d) { setError('起始日期格式不正确'); return; }
    if (form.days < 1 || form.days > 365) { setError('搜索天数应在 1-365 之间'); return; }

    const bride = personToBirthInfo(form.bride, form.calendarType, form.useTrueSolarTime, 'female');
    const groom = personToBirthInfo(form.groom, form.calendarType, form.useTrueSolarTime, 'male');

    const input: JiaquInput = {
      bride,
      groom,
      useTrueSolarTime: form.useTrueSolarTime,
      fatherInLawYearZhi: safeYearZhi(form.calendarType, form.father.birth),
      motherInLawYearZhi: safeYearZhi(form.calendarType, form.mother.birth),
      brideFatherYearZhi: safeYearZhi(form.calendarType, form.brideFather.birth),
      brideMotherYearZhi: safeYearZhi(form.calendarType, form.brideMother.birth),
      groomSiblingZhis: form.groomSiblingZhis,
      brideSiblingZhis: form.brideSiblingZhis,
      startDate: { year: y, month: m, day: d },
      days: form.days,
      blockMonthTypes: form.blockMonths,
      ...form.filters,
      ...form.baziFilters,
    };

    setComputing(true);
    try {
      const r = selectJiaquDates(input);
      setResult(r);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setComputing(false);
    }
  }, [form, brideYearGanZhi, groomYearGanZhi]);

  const handleArchive = useCallback(() => {
    if (!result) return;
    try {
      const noteData = JSON.stringify({
        calendarType: form.calendarType,
        groom: form.groom,
        bride: form.bride,
        father: form.father,
        mother: form.mother,
        brideFather: form.brideFather,
        brideMother: form.brideMother,
        useTrueSolarTime: form.useTrueSolarTime,
        baziFilters: form.baziFilters,
        groomSiblingZhis: form.groomSiblingZhis,
        brideSiblingZhis: form.brideSiblingZhis,
      });
      const newRecord: ArchiveRecord = {
        id: crypto.randomUUID(),
        name: archiveName.trim() || null,
        input: JSON.stringify(result.input),
        result: JSON.stringify(result),
        note: noteData,
        created_at: new Date().toISOString(),
      };
      const next = [newRecord, ...records];
      setRecords(next);
      saveLocalRecords(JIAQU_RECORDS_KEY, next);
      setArchiveName('');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [result, archiveName, records, form]);

  const loadArchive = useCallback((inputJson: string, resultJson: string, noteJson: string | null) => {
    try {
      const r = JSON.parse(resultJson) as JiaquResult;
      const i = JSON.parse(inputJson) as JiaquInput;
      setResult(r);

      type NoteData = {
        calendarType?: CalendarType;
        groom?: PersonData;
        bride?: PersonData;
        father?: ElderInfo | { year: number; month: number; day: number } | null;
        mother?: ElderInfo | { year: number; month: number; day: number } | null;
        brideFather?: ElderInfo | { year: number; month: number; day: number } | null;
        brideMother?: ElderInfo | { year: number; month: number; day: number } | null;
        useTrueSolarTime?: boolean;
        baziFilters?: typeof DEFAULT_BAZI_FILTERS;
        groomSiblingZhis?: string[];
        brideSiblingZhis?: string[];
      };
      let note: NoteData = {};
      if (noteJson) {
        try { note = JSON.parse(noteJson); } catch { }
      }

      const normalizeElder = (v: ElderInfo | { year: number; month: number; day: number } | null | undefined): ElderInfo => {
        if (v && typeof v === 'object') {
          if ('year' in v) return { birth: v as { year: number; month: number; day: number } };
          if ('birth' in v) return { birth: (v as ElderInfo).birth };
        }
        return makeDefaultElder(1968, 6, 15);
      };

      setForm((prev) => ({
        ...prev,
        calendarType: note.calendarType || 'lunar',
        groom: note.groom || prev.groom,
        bride: note.bride || prev.bride,
        father: normalizeElder(note.father),
        mother: normalizeElder(note.mother),
        brideFather: normalizeElder(note.brideFather),
        brideMother: normalizeElder(note.brideMother),
        groomSiblingZhis: note.groomSiblingZhis ?? [],
        brideSiblingZhis: note.brideSiblingZhis ?? [],
        startDate: formatDate(i.startDate.year, i.startDate.month, i.startDate.day),
        days: i.days,
        blockMonths: i.blockMonthTypes || DEFAULT_BLOCK_MONTHS,
        filters: {
          blockYangGong: i.blockYangGong ?? true,
          blockSanNiang: i.blockSanNiang ?? true,
          blockSiLiJue: i.blockSiLiJue ?? true,
          blockJieQiDay: i.blockJieQiDay ?? true,
          blockZhouTangFatal: i.blockZhouTangFatal ?? true,
          blockZhouTangElder: i.blockZhouTangElder ?? true,
          blockMonthPo: i.blockMonthPo ?? true,
          blockChongElder: i.blockChongElder ?? true,
          blockJiaQuShaJi: i.blockJiaQuShaJi ?? true,
        },
        baziFilters: note.baziFilters || {
          blockYinTaiChong: i.blockYinTaiChong ?? true,
          blockYangQiChong: i.blockYangQiChong ?? true,
          blockFuXingChong: i.blockFuXingChong ?? true,
          blockTianSiChong: i.blockTianSiChong ?? true,
          blockTaiYuanChong: i.blockTaiYuanChong ?? true,
          blockDayPillarChong: i.blockDayPillarChong ?? true,
          blockDayPillarXing: i.blockDayPillarXing ?? true,
          blockDayPillarHai: i.blockDayPillarHai ?? true,
          blockGroomDayMasterKe: i.blockGroomDayMasterKe ?? true,
          blockBrideDayMasterKe: i.blockBrideDayMasterKe ?? true,
        },
        useTrueSolarTime: note.useTrueSolarTime ?? i.useTrueSolarTime ?? true,
      }));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  const removeRecord = useCallback((id: string) => {
    const next = records.filter((r) => r.id !== id);
    setRecords(next);
    saveLocalRecords(JIAQU_RECORDS_KEY, next);
  }, [records]);

  const recommended = result?.recommended ?? [];
  const blockedCount = (result?.days ?? []).filter((d) => !d.passed).length;

  const [showHistoryModal, setShowHistoryModal] = useState(false);

  const historyItems = records.map((r) => ({
    id: r.id,
    title: r.name || `存档 #${r.id.slice(0, 8)}`,
    subtitle: `创建时间 ${r.created_at.slice(0, 19).replace('T', ' ')}`,
    date: new Date(r.created_at).toLocaleString(),
  }));

  const handleLoadHistory = (id: string) => {
    const r = records.find((x) => x.id === id);
    if (r) {
      loadArchive(r.input, r.result, r.note);
      setShowHistoryModal(false);
      toast('已加载历史择日', 'success');
    }
  };

  const handleDeleteHistory = (id: string) => {
    removeRecord(id);
  };

  const handleResetForm = () => {
    setForm(INITIAL_FORM);
    setResult(null);
    setError(null);
    setSelectedDay(null);
    toast('已重置', 'success');
  };

  return (
    <PageToolbar
      title="嫁娶择日"
      locked={locked}
      onToggleHistory={() => setShowHistoryModal(true)}
      onSave={handleArchive}
      onReset={handleResetForm}
      onToggleLock={() => setLocked((v) => !v)}
      onOpenSettings={() => setShowSettings(true)}
      canSave={!!result}
    >
      <div className={`min-h-full flex flex-col bg-zw-bg-secondary rounded border border-zw-border ${locked ? 'opacity-50 pointer-events-none' : ''}`}>
        <div className="px-2 py-1.5 border-b border-zw-border flex items-center gap-1.5 flex-wrap shrink-0">
          <div className="flex-1" />
          <div className="flex items-center gap-0.5">
            <span className=" text-[0.6875rem] text-zw-text-secondary">历法</span>
            {(['lunar', 'solar'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setForm({ ...form, calendarType: t })}
                className={[
                  'px-1.5 py-0.5 text-[0.6875rem] rounded transition-colors',
                  form.calendarType === t ? 'text-white' : 'text-zw-text-secondary border border-zw-border hover:bg-zw-bg-tertiary',
                ].join(' ')}
                style={form.calendarType === t ? { background: THEME_RED } : undefined}
              >
                {t === 'lunar' ? '农历' : '公历'}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-1 text-[0.6875rem] cursor-pointer text-zw-text-secondary">
            <input
              type="checkbox"
              checked={form.useTrueSolarTime}
              onChange={(e) => setForm({ ...form, useTrueSolarTime: e.target.checked })}
              className="accent-[var(--zw-theme-red)]"
            />
            真太阳时校正
            {trueSolarMissing && <span className="text-[var(--zw-orange-trad)] ml-1">（经度数据缺失）</span>}
          </label>
        </div>

        {error && (
          <div ref={errorRef} className="mx-2 mt-2 px-2 py-1.5 rounded bg-[var(--zw-red-trad-soft)] border border-[var(--zw-red-trad-border)] flex items-center justify-between shrink-0">
            <span className=" text-[0.6875rem] text-[var(--zw-red-trad)]">{error}</span>
            <button
              onClick={() => setError(null)}
              className="text-[var(--zw-red-trad)] hover:opacity-70 text-sm leading-none ml-2"
            >
              ×
            </button>
          </div>
        )}

        <div className="flex-1 min-h-0 flex flex-col gap-2 p-2 overflow-y-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 shrink-0">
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
              <div className="mt-1.5 pt-1.5 border-t border-zw-border">
                <div className="grid grid-cols-1 gap-1">
                  <ElderField label="翁" value={form.father.birth} onChange={(v) => setForm({ ...form, father: { birth: v } })} calendarType={form.calendarType} />
                  <ElderField label="姑" value={form.mother.birth} onChange={(v) => setForm({ ...form, mother: { birth: v } })} calendarType={form.calendarType} />
                </div>
              </div>
              <SiblingTags
                zhis={form.groomSiblingZhis}
                onChange={(zhis) => setForm({ ...form, groomSiblingZhis: zhis })}
                color="tan"
              />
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
              <div className="mt-1.5 pt-1.5 border-t border-zw-border">
                <div className="grid grid-cols-1 gap-1">
                  <ElderField label="岳父" value={form.brideFather.birth} onChange={(v) => setForm({ ...form, brideFather: { birth: v } })} calendarType={form.calendarType} />
                  <ElderField label="岳母" value={form.brideMother.birth} onChange={(v) => setForm({ ...form, brideMother: { birth: v } })} calendarType={form.calendarType} />
                </div>
              </div>
              <SiblingTags
                zhis={form.brideSiblingZhis}
                onChange={(zhis) => setForm({ ...form, brideSiblingZhis: zhis })}
                color="red-trad"
              />
            </PersonCard>
          </div>

          <section className="bg-zw-bg-primary rounded border border-zw-border p-2 shrink-0">
            <div className="space-y-2">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-2">
                <div>
                  <div className=" text-[0.6875rem] font-medium text-zw-text-primary mb-1">行嫁妨月</div>
                  <div className="grid grid-cols-2 gap-x-1.5 gap-y-0.5">
                    {XINGJIA_TYPE_ORDER.map((t) => (
                      <label key={t} className="flex items-center gap-1 text-[0.6875rem] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.blockMonths.includes(t)}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...form.blockMonths, t]
                              : form.blockMonths.filter((x) => x !== t);
                            setForm({ ...form, blockMonths: next });
                          }}
                          className="accent-[var(--zw-theme-red)]"
                        />
                        <span style={{ color: XINGJIA_COLOR[t] }}>{t}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <div className=" text-[0.6875rem] font-medium text-zw-text-primary mb-1">通书避忌</div>
                  <div className="grid grid-cols-2 gap-x-1.5 gap-y-0.5">
                    {([
                      ['blockYangGong', '杨公忌日'],
                      ['blockSanNiang', '三娘煞日'],
                      ['blockSiLiJue', '四离四绝'],
                      ['blockJieQiDay', '节气正日'],
                      ['blockZhouTangFatal', '周堂夫妇位'],
                      ['blockZhouTangElder', '周堂翁姑位'],
                      ['blockMonthPo', '月破日'],
                      ['blockChongElder', '冲父母属相'],
                      ['blockJiaQuShaJi', '嫁娶煞忌长辈属相'],
                    ] as const).map(([key, label]) => (
                      <label key={key} className="flex items-center gap-1 text-[0.6875rem] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.filters[key]}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              filters: { ...form.filters, [key]: e.target.checked },
                            })
                          }
                          className="accent-[var(--zw-theme-red)]"
                        />
                        <span className="text-zw-text-secondary">{label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <div className=" text-[0.6875rem] font-medium text-zw-text-primary mb-1">四柱合参</div>
                  <div className="grid grid-cols-2 gap-x-1.5 gap-y-0.5">
                    {BAZI_FILTER_LABELS.map(([key, label, sev]) => (
                      <label key={key} className="flex items-center gap-1 text-[0.6875rem] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.baziFilters[key]}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              baziFilters: { ...form.baziFilters, [key]: e.target.checked },
                            })
                          }
                          className="accent-[var(--zw-theme-red)]"
                        />
                        <span
                          style={{ color: sev === 'fatal' ? 'var(--zw-red-trad)' : sev === 'serious' ? 'var(--zw-orange-trad)' : 'var(--zw-gray-muted)' }}
                        >
                          {label}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <Field label="择日起始日期">
                    <input
                      type="date"
                      value={form.startDate}
                      onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                      className="w-full px-1.5 py-1 text-[0.6875rem] bg-zw-bg-secondary border border-zw-border rounded text-zw-text-primary focus:outline-none focus:border-zw-gold"
                    />
                  </Field>
                </div>
                <div className="w-24">
                  <Field label="搜索范围">
                    <Picker
                      value={String(form.days)}
                      onChange={(v) => setForm({ ...form, days: Number(v) })}
                      options={[
                        { value: '183', label: '半年' },
                        { value: '365', label: '一年' },
                      ]}
                      placeholder="范围"
                      className="w-full"
                    />
                  </Field>
                </div>
                <button
                  onClick={handleCompute}
                  disabled={computing}
                  className="px-6 py-1 text-[0.6875rem] font-medium rounded text-white transition-colors disabled:opacity-50 whitespace-nowrap"
                  style={{ background: THEME_RED }}
                >
                  {computeLabel}
                </button>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 shrink-0">
            {monthGuide && (
              <section className="bg-zw-bg-primary rounded border border-zw-border p-2">
                <SectionTitle>女命行嫁月份速查（年支：{brideYearZhi}）</SectionTitle>
                <div className="mt-1.5 space-y-0.5">
                  {XINGJIA_TYPE_ORDER.map((t) => (
                    <div key={t} className="flex items-center justify-between text-[0.6875rem] py-0.5">
                      <span style={{ color: XINGJIA_COLOR[t] }}>{t}</span>
                      <span className="text-zw-text-secondary">
                        {monthGuide[t].map((m) => `${m}月`).join('、')}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className="col-span-2 bg-zw-bg-primary rounded border border-zw-border p-2">
              <SectionTitle>存档管理</SectionTitle>
              {result && (
                <div className="flex gap-1 mt-1 mb-1">
                  <input
                    type="text"
                    placeholder="存档名称（可选）"
                    value={archiveName}
                    onChange={(e) => setArchiveName(e.target.value)}
                    className="flex-1 px-1.5 py-1 text-[0.6875rem] bg-zw-bg-secondary border border-zw-border rounded text-zw-text-primary focus:outline-none focus:border-zw-gold"
                  />
                  <button
                    onClick={handleArchive}
                    className="px-2 py-1 text-[0.6875rem] rounded border border-zw-border text-zw-text-primary hover:bg-zw-bg-tertiary"
                  >
                    保存
                  </button>
                </div>
              )}
              <div className="mt-1 space-y-0.5 max-h-32 overflow-y-auto">
                {records.length === 0 ? (
                  <div className=" text-[0.6875rem] text-zw-text-tertiary py-1.5 text-center">暂无存档</div>
                ) : (
                  records.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center gap-1 px-1.5 py-1 rounded bg-zw-bg-secondary hover:bg-zw-bg-tertiary group"
                    >
                      <button
                        onClick={() => loadArchive(r.input, r.result, r.note)}
                        className="flex-1 text-left text-[0.6875rem] text-zw-text-primary truncate"
                        title={r.name || `存档 ${r.id}`}
                      >
                        {r.name || `存档 #${r.id.slice(0, 8)}`}
                        <span className="text-zw-text-tertiary ml-1">
                          {r.created_at.slice(0, 10)}
                        </span>
                      </button>
                      <button
                        onClick={() => removeRecord(r.id)}
                        className="opacity-100 text-zw-text-tertiary hover:text-[var(--zw-red-trad)] transition-opacity"
                        title="删除"
                        aria-label="删除此择日记录"
                      >
                        <TrashIcon className="w-3 h-3" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          <section ref={resultScrollRef} className="bg-zw-bg-primary rounded border border-zw-border flex-1 min-h-0 flex flex-col">
            <div className="px-2 py-1 border-b border-zw-border flex items-center justify-between shrink-0">
              <SectionTitle>吉日结果</SectionTitle>
              {result && (
                <div className=" text-[0.6875rem] text-zw-text-secondary">
                  可用 <span className="text-[var(--zw-green-trad)] font-medium">{recommended.length}</span> 日 ·
                  不可用 <span className="text-[var(--zw-red-trad)] font-medium">{blockedCount}</span> 日 ·
                  共 {result.days.length} 日
                </div>
              )}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-auto">
              {!result && !computing && (
                <div className="h-full flex items-center justify-center text-[0.6875rem] text-zw-text-tertiary">
                  填写新人信息后点击「开始择日」
                </div>
              )}
              {computing && (
                <div className="h-full flex items-center justify-center text-[0.6875rem] text-zw-text-tertiary">
                  {computeLabel}
                </div>
              )}
              {result && recommended.length === 0 && !computing && (
                <div className="h-full flex items-center justify-center text-[0.6875rem] text-[var(--zw-orange-trad)]">
                  所选范围内无可用吉日，请放宽妨月过滤或扩大搜索天数
                </div>
              )}
              {result && recommended.length > 0 && (
                <table className="w-full text-[0.6875rem] whitespace-nowrap">
                  <thead className="sticky top-0 bg-zw-bg-secondary text-zw-text-secondary">
                    <tr>
                      <th className="text-left px-1 py-0.5 font-normal">公历</th>
                      <th className="text-left px-1 py-0.5 font-normal">农历</th>
                      <th className="text-left px-1 py-0.5 font-normal">日柱</th>
                      <th className="text-left px-1 py-0.5 font-normal">行嫁</th>
                      <th className="text-left px-1 py-0.5 font-normal">黄黑道</th>
                      <th className="text-left px-1 py-0.5 font-normal">周堂</th>
                      <th className="text-left px-1 py-0.5 font-normal">星宿</th>
                      <th className="text-left px-1 py-0.5 font-normal">红鸾天喜</th>
                      <th className="text-left px-1 py-0.5 font-normal">吉时</th>
                      <th className="text-left px-1 py-0.5 font-normal">娶亲送亲</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recommended.map((d) => (
                      <tr
                        key={`${d.solar.year}-${d.solar.month}-${d.solar.day}`}
                        onClick={() => setSelectedDay(d)}
                        className="border-t border-zw-border cursor-pointer hover:bg-zw-bg-tertiary"
                      >
                        <td className="px-1 py-0.5 text-zw-text-primary">
                          {d.solar.month}/{d.solar.day}
                          <span className="text-zw-text-tertiary ml-0.5 text-[0.6875rem] ">周{WEEKDAY_CN[d.solar.weekday]}</span>
                        </td>
                        <td className="px-1 py-0.5 text-zw-text-secondary">{d.lunarText}</td>
                        <td className="px-1 py-0.5 text-zw-text-primary">{d.dayGanZhi}</td>
                        <td className="px-1 py-0.5" style={{ color: XINGJIA_COLOR[d.xingJiaType] }}>
                          {d.xingJiaType}
                        </td>
                        <td className="px-1 py-0.5 text-zw-text-secondary">{d.tianShenType}</td>
                        <td className="px-1 py-0.5 text-zw-text-secondary">{d.zhouTang}</td>
                        <td className="px-1 py-0.5">
                          {d.bazi?.xiu ? (
                            <span style={{ color: d.bazi.xiu.luck === '吉' ? 'var(--zw-green-trad)' : 'var(--zw-red-trad)' }}>
                              {d.bazi.xiu.name}
                            </span>
                          ) : (
                            <span className="text-zw-text-tertiary">—</span>
                          )}
                        </td>
                        <td className="px-1 py-0.5 text-zw-text-secondary">
                          {d.hongLuan && <span className="text-[var(--zw-green-trad)]">红鸾</span>}
                          {d.hongLuan && d.tianXi && ' '}
                          {d.tianXi && <span className="text-[var(--zw-green-trad)]">天喜</span>}
                          {!d.hongLuan && !d.tianXi && <span className="text-zw-text-tertiary">—</span>}
                        </td>
                        <td className="px-1 py-0.5 text-[0.6875rem] ">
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
                        <td className="px-1 py-0.5 text-[0.6875rem] ">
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

        {selectedDay && (
          <DayDetailModal
            day={selectedDay}
            onClose={() => setSelectedDay(null)}
          />
        )}
      </div>

      {showHistoryModal && (
        <HistoryModal
          title="嫁娶择日历史"
          items={historyItems}
          onLoad={handleLoadHistory}
          onDelete={handleDeleteHistory}
          onClose={() => setShowHistoryModal(false)}
        />
      )}

      {showSettings && (
        <SettingsModal title="嫁娶择日设置" onClose={() => setShowSettings(false)}>
          <p className="text-xs text-zw-text-secondary">暂无额外设置项</p>
        </SettingsModal>
      )}
    </PageToolbar>
  );
}
