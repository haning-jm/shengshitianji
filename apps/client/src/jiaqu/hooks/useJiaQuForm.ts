/**
 * 嫁娶择日页面 - 表单状态与计算逻辑 hook
 *
 * 从 JiaQuPage 提取，保持原有行为、状态结构与存档数据结构不变。
 */
import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { selectJiaquDates, XINGJIA_MONTH_TABLE } from '@/jiaqu/core';
import type {
  JiaquInput, JiaquResult, JiaquDayResult, XingJiaMonthType,
} from '@/jiaqu/core';
import type { CalendarType } from '@/shared/components/jiaqu-hehun/BirthDateInput';
import type { PersonData } from '@/shared/components/jiaqu-hehun/PersonCard';
import {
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

export const DEFAULT_BLOCK_MONTHS: XingJiaMonthType[] = ['妨夫主', '妨女身', '妨翁姑', '妨父母'];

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

export type BaziFilterKey = keyof typeof DEFAULT_BAZI_FILTERS;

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

export function useJiaQuForm() {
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
  const [showHistoryModal, setShowHistoryModal] = useState(false);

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

  const handleReset = useCallback(() => {
    setForm(INITIAL_FORM);
    setResult(null);
    setError(null);
    setSelectedDay(null);
  }, []);

  return {
    form,
    setForm,
    result,
    computing,
    error,
    setError,
    selectedDay,
    setSelectedDay,
    archiveName,
    setArchiveName,
    records,
    locked,
    setLocked,
    showSettings,
    setShowSettings,
    showHistoryModal,
    setShowHistoryModal,
    computeLabel,
    groomYearGanZhi,
    brideYearGanZhi,
    groomYearZhi,
    brideYearZhi,
    chongHai,
    trueSolarMissing,
    monthGuide,
    handleCompute,
    handleArchive,
    loadArchive,
    removeRecord,
    handleReset,
  };
}
