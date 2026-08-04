/**
 * 嫁娶择日页面（移动端适配版）
 *
 * 独立于五流派，按传统嫁娶择日方式实现。
 * 命理基准：《钦定协纪辨方书》
 */
import { useMemo, useEffect, useRef, useCallback } from 'react';
import { clsx } from 'clsx';
import { XINGJIA_MONTH_TABLE } from '@/jiaqu/core';
import type { XingJiaMonthType } from '@/jiaqu/core';
import { ZHI_XIAO } from '@/shared/bazi/relations';
import { TrashIcon } from '@/shared/components/icons';
import { PersonCard } from '@/shared/components/jiaqu-hehun/PersonCard';
import { ElderField } from '@/jiaqu/components/ElderField';
import { SiblingTags } from '@/jiaqu/components/SiblingTags';
import { DayDetailModal } from '@/jiaqu/components/DayDetailModal';
import { SectionTitle, Field } from '@/jiaqu/components/helpers';
import { WEEKDAY_CN, XINGJIA_COLOR } from '@/jiaqu/core/constants';
import { Picker } from '@/shared/components/Picker';
import { PageToolbar } from '@/shared/components/PageToolbar';
import { HistoryModal } from '@/shared/components/HistoryModal';
import { SettingsModal } from '@/shared/components/SettingsModal';
import { toast } from '@/shared/components/toast';
import { THEME_RED } from '@/shared/components/jiaqu-hehun/shared';
import { useJiaQuForm, type BaziFilterKey } from '@/jiaqu/hooks/useJiaQuForm';

const XINGJIA_TYPE_ORDER: XingJiaMonthType[] = ['大利', '小利', '妨翁姑', '妨父母', '妨夫主', '妨女身'];

const BAZI_FILTER_LABELS: ReadonlyArray<[BaziFilterKey, string, string]> = [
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

export function JiaQuPage() {
  const {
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
  } = useJiaQuForm();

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

  const recommended = result?.recommended ?? [];
  const blockedCount = (result?.days ?? []).filter((d) => !d.passed).length;

  const historyItems = useMemo(() => records.map((r) => ({
    id: r.id,
    title: r.name || `存档 #${r.id.slice(0, 8)}`,
    subtitle: `创建时间 ${r.created_at.slice(0, 19).replace('T', ' ')}`,
    date: new Date(r.created_at).toLocaleString(),
  })), [records]);

  const handleLoadHistory = useCallback((id: string) => {
    const r = records.find((x) => x.id === id);
    if (r) {
      loadArchive(r.input, r.result, r.note);
      setShowHistoryModal(false);
      toast('已加载历史择日', 'success');
    }
  }, [records, loadArchive, setShowHistoryModal]);

  const handleDeleteHistory = useCallback((id: string) => {
    removeRecord(id);
  }, [removeRecord]);

  const handleResetForm = useCallback(() => {
    handleReset();
    toast('已重置', 'success');
  }, [handleReset]);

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
