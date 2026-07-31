/**
 * 男女合婚页面（移动端适配版）
 *
 * 命理基准：《渊海子平》《三命通会》
 */
import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { ZHI_XIAO } from '@/shared/bazi/relations';
import type { BirthDate, CalendarType } from '@/shared/components/jiaqu-hehun/BirthDateInput';
import type { PersonData } from '@/shared/components/jiaqu-hehun/PersonCard';
import { PersonCard } from '@/shared/components/jiaqu-hehun/PersonCard';
import { computeProfessionalHehun, normalizeLegacyJudgment } from '@/hehun/core';
import type { ProfessionalHehunReport } from '@/hehun/core';
import { ProfessionalReport } from '@/hehun/components/ProfessionalReport';
import { HehunAIChat } from '@/hehun/components/HehunAIChat';
import { PageToolbar } from '@/shared/components/PageToolbar';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import { HistoryModal } from '@/shared/components/HistoryModal';
import { SettingsModal } from '@/shared/components/SettingsModal';
import { toast } from '@/shared/components/toast';
import {
  THEME_RED,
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

export function HehunPage() {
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

  const errorRef = useRef<HTMLDivElement>(null);
  const warningRef = useRef<HTMLDivElement>(null);
  const profResultScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (error && errorRef.current) errorRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [error]);
  useEffect(() => {
    if (warning && warningRef.current) warningRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [warning]);
  useEffect(() => {
    if (profResult && profResultScrollRef.current) {
      profResultScrollRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [profResult]);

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
  }, [form]);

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

  const historyItems = useMemo(() => records.map((r) => ({
    id: r.id,
    title: r.name || `存档 #${r.id.slice(0, 8)}`,
    subtitle: r.created_at.slice(0, 19).replace('T', ' '),
  })), [records]);

  const handleLoadHistory = useCallback((id: string) => {
    const r = records.find((x) => x.id === id);
    if (r) {
      loadArchive(r.input, r.result, r.note);
      setShowHistoryModal(false);
      toast('已加载历史合婚', 'success');
    }
  }, [records, loadArchive]);

  const handleDeleteHistory = useCallback((id: string) => {
    removeRecord(id);
  }, [removeRecord]);

  const handleResetForm = useCallback(() => {
    handleReset();
    setShowHistoryModal(false);
  }, [handleReset]);

  return (
    <PageToolbar
      title="男女合婚"
      locked={locked}
      onToggleHistory={() => setShowHistoryModal(true)}
      onSave={() => {}}
      onReset={handleResetForm}
      onToggleLock={() => setLocked((v) => !v)}
      onOpenSettings={() => setShowSettings(true)}
      hideSave
    >
      <div className="h-full flex flex-col gap-3 overflow-y-auto">
        <div className={`shrink-0 bg-zw-bg-secondary rounded border border-zw-border px-2 py-1.5 flex items-center gap-1.5 flex-wrap ${locked ? 'opacity-50 pointer-events-none' : ''}`}>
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

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', width: '100%' }}>
          <PersonCard
            title=""
            person={form.male}
            onChange={(p) => setForm({ ...form, male: p })}
            calendarType={form.calendarType}
            yearGanZhi={maleYearGanZhi}
            shengXiao={ZHI_XIAO[ganZhiToZhi(maleYearGanZhi)] ?? ''}
            chongHai={chongHai}
            baziChart={profResult?.maleChart}
            gender="male"
            centered
          />
          <PersonCard
            title=""
            person={form.female}
            onChange={(p) => setForm({ ...form, female: p })}
            calendarType={form.calendarType}
            yearGanZhi={femaleYearGanZhi}
            shengXiao={ZHI_XIAO[ganZhiToZhi(femaleYearGanZhi)] ?? ''}
            chongHai={chongHai}
            baziChart={profResult?.femaleChart}
            gender="female"
            centered
          />
        </div>

        {warning && (
          <div ref={warningRef} className="px-2 py-1.5 rounded bg-[var(--zw-orange-trad-soft)] border border-[var(--zw-orange-trad-border)] flex items-center justify-between shrink-0">
            <span className=" text-[0.6875rem] text-[var(--zw-orange-trad)]">⚠ {warning}</span>
            <button onClick={() => setWarning(null)} className="text-[var(--zw-orange-trad)] hover:opacity-70 text-sm ml-2">×</button>
          </div>
        )}

        {error && (
          <div ref={errorRef} className="px-2 py-1.5 rounded bg-[var(--zw-red-trad-soft)] border border-[var(--zw-red-trad-border)] flex items-center justify-between shrink-0">
            <span className=" text-[0.6875rem] text-[var(--zw-red-trad)]">{error}</span>
            <button onClick={() => setError(null)} className="text-[var(--zw-red-trad)] hover:opacity-70 text-sm ml-2">×</button>
          </div>
        )}

        <div className="flex justify-center gap-3 shrink-0">
          <button
            onClick={handleCompute}
            disabled={loading}
            className="px-8 py-2 text-sm font-medium rounded text-white transition-colors disabled:opacity-50 flex items-center gap-2"
            style={{ background: THEME_RED }}
          >
            {loading && (
              <span className="inline-block w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            )}
            {loading ? '推算中...' : '开始合婚'}
          </button>
          <button
            onClick={handleReset}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium rounded border border-zw-border text-zw-text-secondary hover:bg-zw-bg-tertiary transition-colors disabled:opacity-50"
          >
            重置表单
          </button>
        </div>

        {profResult && (
          <div ref={profResultScrollRef} className="shrink-0">
            <ErrorBoundary>
              <ProfessionalReport report={profResult} />
            </ErrorBoundary>
          </div>
        )}

        <div className="h-[500px] shrink-0">
          <HehunAIChat report={profResult} />
        </div>
      </div>

      {showHistoryModal && (
        <HistoryModal
          title="合婚历史"
          items={historyItems}
          onLoad={handleLoadHistory}
          onDelete={handleDeleteHistory}
          onClose={() => setShowHistoryModal(false)}
        />
      )}

      {showSettings && (
        <SettingsModal title="合婚设置" onClose={() => setShowSettings(false)}>
          <p className="text-xs text-zw-text-secondary">暂无额外设置项</p>
        </SettingsModal>
      )}
    </PageToolbar>
  );
}
