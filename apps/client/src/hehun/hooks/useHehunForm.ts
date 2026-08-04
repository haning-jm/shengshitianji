/**
 * 男女合婚页面 - 合婚计算与存档逻辑 hook
 *
 * 从 HehunPage 提取，保持原有行为、状态结构与存档数据结构不变。
 */
import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { computeProfessionalHehun, normalizeLegacyJudgment } from '@/hehun/core';
import type { ProfessionalHehunReport } from '@/hehun/core';
import type { BirthDate, CalendarType } from '@/shared/components/jiaqu-hehun/BirthDateInput';
import type { PersonData } from '@/shared/components/jiaqu-hehun/PersonCard';
import {
  makeDefaultPerson,
  ganZhiToZhi,
  safeYearGanZhi,
  getChongHai,
  getLongitude,
  isValidBirthDate,
  personToBirthInfo,
  loadLocalRecords,
  saveLocalRecords,
  HEHUN_RECORDS_KEY,
  type ArchiveRecord,
} from '@/shared/components/jiaqu-hehun/shared';
import { toast } from '@/shared/components/toast';

const INITIAL_FORM = {
  male: makeDefaultPerson(1998, 6, 15),
  female: makeDefaultPerson(2000, 6, 15),
  calendarType: 'lunar' as CalendarType,
  useTrueSolarTime: true,
};

const HEHUN_LOCK_KEY = 'ziwei-hehun-locked';
const HEHUN_STATE_KEY = 'ziwei-hehun-state-locked';

function loadLockedState(): { form: typeof INITIAL_FORM; profResult: ProfessionalHehunReport | null } | null {
  try {
    const isLocked = localStorage.getItem(HEHUN_LOCK_KEY) === 'true';
    if (!isLocked) return null;
    const raw = localStorage.getItem(HEHUN_STATE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    const profResult = saved.profResult
      ? (saved.profResult.judgment
        ? { ...saved.profResult, judgment: normalizeLegacyJudgment(saved.profResult.judgment) }
        : saved.profResult)
      : null;
    return { form: saved.form || INITIAL_FORM, profResult };
  } catch { return null; }
}

export function useHehunForm() {
  const [form, setForm] = useState(() => loadLockedState()?.form ?? INITIAL_FORM);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [profResult, setProfResult] = useState<ProfessionalHehunReport | null>(() => loadLockedState()?.profResult ?? null);

  const [records, setRecords] = useState<ArchiveRecord[]>(() => loadLocalRecords(HEHUN_RECORDS_KEY));
  const [locked, setLocked] = useState(() => {
    try { return localStorage.getItem(HEHUN_LOCK_KEY) === 'true'; } catch { return false; }
  });
  const [showSettings, setShowSettings] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  // locked 状态持久化
  useEffect(() => {
    try { localStorage.setItem(HEHUN_LOCK_KEY, String(locked)); } catch { /* ignore */ }
  }, [locked]);

  // 用 ref 跟踪最新值，供卸载时读取
  const lockedRef = useRef(locked);
  lockedRef.current = locked;
  const formRef = useRef(form);
  formRef.current = form;
  const profResultRef = useRef(profResult);
  profResultRef.current = profResult;

  // 卸载时：locked 则保存，否则清除
  useEffect(() => {
    return () => {
      try {
        if (lockedRef.current) {
          localStorage.setItem(HEHUN_STATE_KEY, JSON.stringify({
            form: formRef.current,
            profResult: profResultRef.current,
          }));
        } else {
          localStorage.removeItem(HEHUN_STATE_KEY);
        }
      } catch { /* ignore */ }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setProfResult(null);
    setError(null);
    setWarning(null);
  }, [
    form.male.birth, form.female.birth,
    form.male.hour, form.female.hour,
    form.calendarType, form.useTrueSolarTime,
    form.male.province, form.male.city,
    form.female.province, form.female.city,
  ]);

  const maleYearGanZhi = useMemo(
    () => safeYearGanZhi(form.calendarType, form.male.birth),
    [form.calendarType, form.male.birth],
  );
  const femaleYearGanZhi = useMemo(
    () => safeYearGanZhi(form.calendarType, form.female.birth),
    [form.calendarType, form.female.birth],
  );
  const chongHai = useMemo(
    () => getChongHai(ganZhiToZhi(maleYearGanZhi), ganZhiToZhi(femaleYearGanZhi)),
    [maleYearGanZhi, femaleYearGanZhi],
  );

  const trueSolarMissing = useMemo(() => {
    if (!form.useTrueSolarTime) return false;
    return !getLongitude(form.male.province, form.male.city) || !getLongitude(form.female.province, form.female.city);
  }, [form.female.city, form.female.province, form.male.city, form.male.province, form.useTrueSolarTime]);

  const handleReset = useCallback(() => {
    setForm(INITIAL_FORM);
    setProfResult(null);
    setError(null);
    setWarning(null);
  }, []);

  const computingRef = useRef(false);
  const handleCompute = useCallback(async () => {
    if (computingRef.current) return;
    if (form.male.hour < 0 || form.male.hour > 12) { setError('请选择男方出生时辰'); return; }
    if (form.female.hour < 0 || form.female.hour > 12) { setError('请选择女方出生时辰'); return; }
    if (!isValidBirthDate(form.calendarType, form.male.birth)) { setError('男方出生日期不合法，请检查年月日'); return; }
    if (!isValidBirthDate(form.calendarType, form.female.birth)) { setError('女方出生日期不合法，请检查年月日'); return; }
    computingRef.current = true;
    setError(null);
    setLoading(true);
    try {
      // 让 loading 先渲染（React 18 batching 会合并同步 setState，需让出一帧）
      await new Promise(resolve => setTimeout(resolve, 0));
      const male = personToBirthInfo(form.male, form.calendarType, form.useTrueSolarTime, 'male');
      const female = personToBirthInfo(form.female, form.calendarType, form.useTrueSolarTime, 'female');
      const r = computeProfessionalHehun({ male, female });
      setProfResult(r);

      // 自动保存到历史记录
      const maleName = form.male.name || '男方';
      const femaleName = form.female.name || '女方';
      const newRecord: ArchiveRecord = {
        id: Date.now().toString(),
        name: `${maleName} × ${femaleName}`,
        input: JSON.stringify(r.input),
        result: JSON.stringify(r),
        note: JSON.stringify({
          male: form.male,
          female: form.female,
          calendarType: form.calendarType,
          useTrueSolarTime: form.useTrueSolarTime,
        }),
        created_at: new Date().toISOString(),
      };
      const next = [newRecord, ...records];
      setRecords(next);
      saveLocalRecords(HEHUN_RECORDS_KEY, next);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
      computingRef.current = false;
    }
  }, [form, records]);

  const loadArchive = useCallback((inputJson: string, resultJson: string, noteJson?: string | null) => {
    try {
      const input = JSON.parse(inputJson);
      const result = JSON.parse(resultJson);
      if (result.judgment) {
        result.judgment = normalizeLegacyJudgment(result.judgment);
      }
      let note: {
        male?: PersonData;
        female?: PersonData;
        calendarType?: CalendarType;
        useTrueSolarTime?: boolean;
      } = {};
      if (noteJson) {
        try { note = JSON.parse(noteJson); } catch { }
      }

      const lateZiShiParts: string[] = [];
      const invalidHourParts: { label: string; hour: number }[] = [];
      function birthInfoToPersonData(info: Record<string, unknown>, label: string): PersonData {
        const calendarType = (info.calendarType as CalendarType) || 'lunar';
        const birth = calendarType === 'lunar' && info.lunarDate
          ? (info.lunarDate as BirthDate)
          : { year: Number(info.year) || 1998, month: Number(info.month) || 6, day: Number(info.day) || 15 };
        const rawHour = Number(info.hour) || 0;
        if (rawHour === 12) {
          lateZiShiParts.push(label);
        } else if (rawHour > 12 || rawHour < 0) {
          invalidHourParts.push({ label, hour: rawHour });
        }
        return {
          name: String(info.name || ''),
          birth,
          hour: rawHour > 12 || rawHour < 0 ? 0 : rawHour,
          province: String(info.province || ''),
          city: String(info.city || ''),
        };
      }

      setForm((prev) => ({
        male: note.male ?? (input.male ? birthInfoToPersonData(input.male as Record<string, unknown>, '男方') : prev.male),
        female: note.female ?? (input.female ? birthInfoToPersonData(input.female as Record<string, unknown>, '女方') : prev.female),
        calendarType: note.calendarType ?? ((input.male?.calendarType as CalendarType) || input.calendarType || 'lunar'),
        useTrueSolarTime: note.useTrueSolarTime ?? input.useTrueSolarTime ?? true,
      }));
      setProfResult(result);
      const infoParts: string[] = [];
      if (lateZiShiParts.length > 0) infoParts.push(`${lateZiShiParts.join('、')}为晚子时，已按晚子时排盘，请核对。`);
      if (invalidHourParts.length > 0) {
        infoParts.push(`${invalidHourParts.map((p) => `${p.label}(${p.hour})`).join('、')}原存档时辰异常，已按子时处理，请核对。`);
      }
      setWarning(infoParts.length > 0 ? infoParts.join(' ') : null);
      setError(null);
      toast('历史合婚加载成功', 'success');
    } catch {
      setError('存档数据损坏，无法加载');
    }
  }, []);

  const removeRecord = useCallback((id: string) => {
    const next = records.filter((r) => r.id !== id);
    setRecords(next);
    saveLocalRecords(HEHUN_RECORDS_KEY, next);
  }, [records]);

  return {
    form,
    setForm,
    loading,
    error,
    setError,
    warning,
    setWarning,
    profResult,
    records,
    locked,
    setLocked,
    showSettings,
    setShowSettings,
    showHistoryModal,
    setShowHistoryModal,
    maleYearGanZhi,
    femaleYearGanZhi,
    chongHai,
    trueSolarMissing,
    handleReset,
    handleCompute,
    loadArchive,
    removeRecord,
  };
}
