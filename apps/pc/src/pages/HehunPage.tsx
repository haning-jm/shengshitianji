/**
 * 男女合婚页面（桌面端独立页面，对齐网页端）
 *
 * 命理基准：《渊海子平》《三命通会》
 */
import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { Solar, Lunar } from 'lunar-javascript';
import { ZHI_XIAO } from '@/core/bazi/jiaqu/constants';
import { isChong, isHai, isXing, isSanHe, isLiuHe } from '@/core/bazi/jiaqu';
import type { BirthDate, CalendarType } from '@/components/jiaqu/BirthDateInput';
import type { PersonData } from '@/components/jiaqu/PersonCard';
import { PersonCard } from '@/components/jiaqu/PersonCard';
import { computeProfessionalHehun, normalizeLegacyJudgment } from '@/core/bazi/hehun';
import type { ProfessionalHehunReport } from '@/core/bazi/hehun';
import { ProfessionalReport } from '@/components/hehun/ProfessionalReport';
import { HehunAIChat } from '@/shared/components/HehunAIChat';
import { GenericToolbar } from '@/components/layout/GenericToolbar';
import { HistoryModal } from '@/shared/components/HistoryModal';
import { SettingsModal } from '@/shared/components/SettingsModal';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { PROVINCES } from '@/core/ziwei/cities';
import { toast } from '@/components/ui/toast';

// ===== 常量 =====
const THEME_RED = 'var(--zw-theme-red)';
const HEHUN_LOCK_KEY = 'ziwei-hehun-locked';
const HEHUN_STATE_KEY = 'ziwei-hehun-state-locked';
const HEHUN_RECORDS_KEY = 'ziwei-hehun-records-v1';

interface ArchiveRecord {
  id: string;
  name: string;
  input: string;
  result: string;
  note: string;
  created_at: string;
}

function loadLocalRecords(): ArchiveRecord[] {
  try {
    const raw = localStorage.getItem(HEHUN_RECORDS_KEY);
    return raw ? (JSON.parse(raw) as ArchiveRecord[]) : [];
  } catch { return []; }
}

function saveLocalRecords(items: ArchiveRecord[]) {
  try { localStorage.setItem(HEHUN_RECORDS_KEY, JSON.stringify(items.slice(0, 50))); } catch { /* ignore */ }
}

function makeDefaultPerson(year: number, month: number, day: number): PersonData {
  return {
    name: '',
    birth: { year, month, day },
    hour: 0,
    province: PROVINCES[0]?.name || '',
    city: PROVINCES[0]?.cities[0]?.name || '',
  };
}

const INITIAL_FORM = {
  male: makeDefaultPerson(1998, 6, 15),
  female: makeDefaultPerson(2000, 6, 15),
  calendarType: 'lunar' as CalendarType,
  useTrueSolarTime: true,
};

// ===== 工具函数 =====
function ganZhiToZhi(ganZhi: string): string {
  return ganZhi.length === 2 ? ganZhi[1] : '';
}

function safeYearGanZhi(calendarType: CalendarType, d: BirthDate): string {
  try {
    if (calendarType === 'solar') {
      return Solar.fromYmdHms(d.year, d.month, d.day, 12, 0, 0).getLunar().getYearInGanZhiExact();
    }
    return Lunar.fromYmdHms(d.year, d.month, d.day, 12, 0, 0).getYearInGanZhiExact();
  } catch { return ''; }
}

function getLongitude(province: string, city: string): number | undefined {
  const prov = PROVINCES.find((p) => p.name === province);
  const c = prov?.cities.find((cc) => cc.name === city);
  return c?.longitude;
}

function isValidBirthDate(calendarType: CalendarType, d: BirthDate): boolean {
  if (d.month < 1 || d.month > 12 || d.day < 1 || d.day > 31) return false;
  try {
    if (calendarType === 'solar') {
      const date = new Date(d.year, d.month - 1, d.day);
      return date.getFullYear() === d.year && date.getMonth() === d.month - 1 && date.getDate() === d.day;
    }
    const l = Lunar.fromYmd(d.year, d.month, d.day);
    return l.getYear() === d.year && l.getMonth() === d.month && l.getDay() === d.day;
  } catch { return false; }
}

function personToBirthInfo(
  person: PersonData,
  calendarType: CalendarType,
  useTrueSolar: boolean,
  gender: 'male' | 'female',
) {
  const longitude = useTrueSolar ? getLongitude(person.province, person.city) : undefined;
  const base: Record<string, unknown> = {
    year: person.birth.year, month: person.birth.month, day: person.birth.day,
    hour: person.hour, gender, name: person.name,
    province: person.province, city: person.city, longitude, isLateZiShi: person.hour === 12,
  };
  if (calendarType === 'lunar') {
    base.calendarType = 'lunar';
    base.lunarDate = { year: person.birth.year, month: person.birth.month, day: person.birth.day };
  }
  return base as any;
}

function getChongHaiInfo(a: string | undefined, b: string | undefined): { text: string; color: string } {
  if (!a || !b) return { text: '—', color: 'var(--zw-gray-muted)' };
  if (isChong(a, b)) return { text: '六冲（凶）', color: 'var(--zw-red-trad)' };
  if (isHai(a, b)) return { text: '相害（凶）', color: 'var(--zw-red-trad)' };
  if (isXing(a, b)) return { text: '相刑（凶）', color: 'var(--zw-red-trad)' };
  if (isSanHe(a, b)) return { text: '三合（吉）', color: 'var(--zw-green-trad)' };
  if (isLiuHe(a, b)) return { text: '六合（吉）', color: 'var(--zw-green-trad)' };
  return { text: '无冲害', color: 'var(--zw-gray-muted)' };
}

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

// ===== 主组件 =====
export function HehunPage() {
  const [form, setForm] = useState(() => loadLockedState()?.form ?? INITIAL_FORM);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [profResult, setProfResult] = useState<ProfessionalHehunReport | null>(() => loadLockedState()?.profResult ?? null);

  const [records, setRecords] = useState<ArchiveRecord[]>(() => loadLocalRecords());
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
  }, []);

  useEffect(() => {
    saveLocalRecords(records);
  }, [records]);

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
    () => getChongHaiInfo(ganZhiToZhi(maleYearGanZhi), ganZhiToZhi(femaleYearGanZhi)),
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
      await new Promise(resolve => setTimeout(resolve, 0));
      const male = personToBirthInfo(form.male, form.calendarType, form.useTrueSolarTime, 'male');
      const female = personToBirthInfo(form.female, form.calendarType, form.useTrueSolarTime, 'female');
      const r = computeProfessionalHehun({ male, female });
      setProfResult(r);

      // 自动保存到 localStorage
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
      setRecords((prev) => {
        const next = [newRecord, ...prev].slice(0, 50);
        return next;
      });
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
      if (result.judgment) { result.judgment = normalizeLegacyJudgment(result.judgment); }
      let note: {
        male?: PersonData; female?: PersonData;
        calendarType?: CalendarType; useTrueSolarTime?: boolean;
      } = {};
      if (noteJson) { try { note = JSON.parse(noteJson); } catch { } }

      const lateZiShiParts: string[] = [];
      const invalidHourParts: { label: string; hour: number }[] = [];
      function birthInfoToPersonData(info: Record<string, unknown>, label: string): PersonData {
        const calType = (info.calendarType as CalendarType) || 'lunar';
        const birth = calType === 'lunar' && info.lunarDate
          ? (info.lunarDate as BirthDate)
          : { year: Number(info.year) || 1998, month: Number(info.month) || 6, day: Number(info.day) || 15 };
        const rawHour = Number(info.hour) || 0;
        if (rawHour === 12) lateZiShiParts.push(label);
        else if (rawHour > 12 || rawHour < 0) invalidHourParts.push({ label, hour: rawHour });
        return {
          name: String(info.name || ''), birth,
          hour: rawHour > 12 || rawHour < 0 ? 0 : rawHour,
          province: String(info.province || ''), city: String(info.city || ''),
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
      if (invalidHourParts.length > 0) infoParts.push(`${invalidHourParts.map((p) => `${p.label}(${p.hour})`).join('、')}原存档时辰异常，已按子时处理，请核对。`);
      setWarning(infoParts.length > 0 ? infoParts.join(' ') : null);
      setError(null);
      toast('历史合婚加载成功', 'success');
    } catch { setError('存档数据损坏，无法加载'); }
  }, []);

  const removeRecord = useCallback((id: string) => {
    setRecords((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const historyItems = useMemo(() => records.map((r) => ({
    id: r.id,
    title: r.name || `存档 #${r.id.slice(0, 8)}`,
    subtitle: r.created_at.slice(0, 19).replace('T', ' '),
    date: new Date(r.created_at).toLocaleString(),
  })), [records]);

  const handleLoadHistory = useCallback((id: string) => {
    const r = records.find((x) => x.id === id);
    if (r) {
      loadArchive(r.input, r.result, r.note);
      setShowHistoryModal(false);
    }
  }, [records, loadArchive]);

  const handleDeleteHistory = useCallback((id: string) => {
    removeRecord(id);
  }, [removeRecord]);

  return (
    <GenericToolbar
      title="男女合婚"
      locked={locked}
      onHistory={() => setShowHistoryModal(true)}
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
            {trueSolarMissing && <span className="text-[var(--zw-orange-trad)] ml-1">（经度数据缺失）</span>}
          </label>
        </div>

        {/* 双方 PersonCard */}
        <div className="grid grid-cols-2 gap-3">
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

        {/* 警告提示 */}
        {warning && (
          <div ref={warningRef} className="px-3 py-2 rounded bg-[var(--zw-orange-trad)]/10 border border-[var(--zw-orange-trad)]/40 flex items-center justify-between">
            <span className="text-xs text-[var(--zw-orange-trad)]">⚠ {warning}</span>
            <button onClick={() => setWarning(null)} className="text-[var(--zw-orange-trad)] hover:opacity-70 text-sm ml-3">×</button>
          </div>
        )}

        {/* 错误提示 */}
        {error && (
          <div ref={errorRef} className="px-3 py-2 rounded bg-[var(--zw-red-trad)]/10 border border-[var(--zw-red-trad)]/30 flex items-center justify-between">
            <span className="text-xs text-[var(--zw-red-trad)]">{error}</span>
            <button onClick={() => setError(null)} className="text-[var(--zw-red-trad)] hover:opacity-70 text-sm ml-3">×</button>
          </div>
        )}

        {/* 开始按钮 */}
        <div className="flex justify-center gap-3">
          <button
            onClick={handleCompute}
            disabled={loading || locked}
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
            disabled={loading || locked}
            className="px-4 py-2 text-sm font-medium rounded border border-zw-border text-zw-text-secondary hover:bg-zw-bg-tertiary transition-colors disabled:opacity-50"
          >
            重置表单
          </button>
        </div>

        {/* 结果展示 */}
        {profResult && (
          <div ref={profResultScrollRef} className="shrink-0">
            <ErrorBoundary>
              <ProfessionalReport report={profResult} />
            </ErrorBoundary>
          </div>
        )}
      </div>

      {/* 合婚命理解读 */}
      <div className="h-[500px]">
        <HehunAIChat report={profResult} />
      </div>

      {/* 历史存档弹窗 */}
      {showHistoryModal && (
        <HistoryModal
          title="合婚历史"
          items={historyItems}
          onLoad={handleLoadHistory}
          onDelete={handleDeleteHistory}
          onClose={() => setShowHistoryModal(false)}
        />
      )}

      {/* 设置弹窗 */}
      {showSettings && (
        <SettingsModal title="合婚设置" onClose={() => setShowSettings(false)}>
          <p className="text-xs text-zw-text-secondary">当前版本暂无额外设置项</p>
        </SettingsModal>
      )}
    </GenericToolbar>
  );
}
