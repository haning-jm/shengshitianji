/**
 * 男女合婚页面（移动端适配版）
 *
 * 命理基准：《渊海子平》《三命通会》
 */
import { useMemo, useEffect, useRef, useCallback } from 'react';
import { ZHI_XIAO } from '@/shared/bazi/relations';
import { PersonCard } from '@/shared/components/jiaqu-hehun/PersonCard';
import { ProfessionalReport } from '@/hehun/components/ProfessionalReport';
import { HehunAIChat } from '@/hehun/components/HehunAIChat';
import { PageToolbar } from '@/shared/components/PageToolbar';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import { HistoryModal } from '@/shared/components/HistoryModal';
import { SettingsModal } from '@/shared/components/SettingsModal';
import { toast } from '@/shared/components/toast';
import { THEME_RED, ganZhiToZhi } from '@/shared/components/jiaqu-hehun/shared';
import { useHehunForm } from '@/hehun/hooks/useHehunForm';
import { clsx } from 'clsx';

export function HehunPage() {
  const {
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
  } = useHehunForm();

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
  }, [records, loadArchive, setShowHistoryModal]);

  const handleDeleteHistory = useCallback((id: string) => {
    removeRecord(id);
  }, [removeRecord]);

  const handleResetForm = useCallback(() => {
    handleReset();
    setShowHistoryModal(false);
  }, [handleReset, setShowHistoryModal]);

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
                className={clsx(
                  'px-1.5 py-0.5 text-[0.6875rem] rounded transition-colors',
                  form.calendarType === t ? 'text-white' : 'text-zw-text-secondary border border-zw-border hover:bg-zw-bg-tertiary',
                )}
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

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 w-full">
          <PersonCard
            title="男命"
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
            title="女命"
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
