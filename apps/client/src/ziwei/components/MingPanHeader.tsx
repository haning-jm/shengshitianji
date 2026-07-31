import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useChartStore, type HistoryItem } from '@/ziwei/store/chartStore';
import { BRANCHES } from '@/ziwei/core/constants';
import { formatTraditionalLunarDate, birthInfoKey } from '@/shared/utils/ziwei-share';
import { toast } from '@/shared/components/toast';
import { HistoryModal } from '@/shared/components/HistoryModal';
import { SettingsModal } from '@/shared/components/SettingsModal';
import { LockIcon, UnlockIcon, SettingsIcon, ClockIcon, RefreshIcon, DownloadIcon, UploadIcon, StarIcon, Share2Icon } from '@/ziwei/components/icons';
import type { School } from '@/ziwei/core/school-config';
import { useFavoriteStore } from '@/shared/store/favoriteStore';
import { saveTextFile } from '@/shared/platform/fs';

const SCHOOL_OPTIONS: { value: School; label: string }[] = [
  { value: 'nihaixia', label: '倪海厦（北派）' },
  { value: 'zhongzhou', label: '中州派' },
  { value: 'feixing', label: '飞星派' },
];

const ZODIAC = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];

/** 比较收藏项的birthInfo与当前命盘的birthInfo是否匹配（兼容旧版含calendarType的key） */
function matchesFav(favBirthInfo: string, info: { year: number; month: number; day: number; hour: number; gender: string }): boolean {
  // 优先字符串完全匹配（新版数据）
  if (favBirthInfo === birthInfoKey(info)) return true;
  // 兼容旧版：解析JSON后比较5个核心字段
  try {
    const parsed = JSON.parse(favBirthInfo);
    return parsed.year === info.year
      && parsed.month === info.month
      && parsed.day === info.day
      && parsed.hour === info.hour
      && parsed.gender === info.gender;
  } catch {
    return false;
  }
}

export interface MingPanHeaderProps {
  locked?: boolean;
  onLockToggle?: () => void;
  onShare?: () => void;
}

export function MingPanHeader({ locked = false, onLockToggle, onShare }: MingPanHeaderProps) {
  const navigate = useNavigate();
  const {
    chart,
    history,
    school,
    setSchool,
    loadChart,
    removeHistory,
    clearCurrentChart,
    exportChartToJson,
    importChartFromJson,
  } = useChartStore();

  const [showHistory, setShowHistory] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { favorites, addFavorite, removeFavorite } = useFavoriteStore();

  if (!chart) return null;

  const info = chart.birthInfo;
  const genderText = info.gender === 'male' ? '男' : '女';
  const hourBranch = BRANCHES[info.hour] ?? '';
  const isFav = favorites.some((f) => matchesFav(f.birthInfo, info));

  const handleFavorite = () => {
    try {
      if (isFav) {
        const fav = favorites.find((f) => matchesFav(f.birthInfo, info));
        if (fav) removeFavorite(fav.id);
      } else {
        addFavorite(chart);
      }
    } catch (err) {
      toast('收藏操作失败：' + (err instanceof Error ? err.message : String(err)), 'error');
    }
  };

  const dateText = info.calendarType === 'lunar' && info.lunarDate
    ? `农历 ${info.lunarDate.year}年 ${formatTraditionalLunarDate(info.lunarDate.month, info.lunarDate.day)}（公历 ${info.year}-${info.month}-${info.day}）`
    : `农历 ${chart.displayLunarInfo.lunarYear}年 ${formatTraditionalLunarDate(chart.displayLunarInfo.lunarMonth, chart.displayLunarInfo.lunarDay)}（公历 ${info.year}-${info.month}-${info.day}）`;

  const displayLunar = chart.displayLunarInfo;
  const virtualAge = new Date().getFullYear() - displayLunar.lunarYear + 1;
  const zodiac = ZODIAC[displayLunar.yearBranch] ?? '';

  const btnClass =
    'flex items-center gap-1 px-2 py-1 rounded-md text-[0.6875rem] font-medium border border-zw-border bg-zw-bg-primary text-zw-text-secondary hover:text-zw-accent hover:border-zw-accent/40 transition-colors disabled:opacity-50';

  const handleReset = () => {
    clearCurrentChart();
    navigate('/ziwei');
  };

  const handleSave = () => {
    if (!chart) return;
    const item: HistoryItem = {
      id: crypto.randomUUID(),
      birthInfo: chart.birthInfo,
      chart,
      createdAt: Date.now(),
    };
    useChartStore.setState((state) => {
      const next = [item, ...state.history].slice(0, 50);
      return { history: next };
    });
    toast('保存成功', 'success');
  };

  const handleExport = async () => {
    const json = exportChartToJson();
    if (!json) {
      toast('导出失败：无命盘数据', 'error');
      return;
    }
    const name = info.name || '未命名';
    const dateStr = `${info.year}${String(info.month).padStart(2, '0')}${String(info.day).padStart(2, '0')}`;
    const defaultName = `紫微命盘_${name}_${dateStr}.json`;
    const saved = await saveTextFile(defaultName, json);
    if (saved) toast('已导出', 'success');
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const text = String(reader.result || '');
      try {
        const item = await importChartFromJson(text);
        if (item) {
          toast(`导入成功：${item.birthInfo.name || '未命名命盘'}`, 'success');
        }
      } catch (err) {
        toast('导入失败：' + (err instanceof Error ? err.message : '文件格式无效'), 'error');
      }
    };
    reader.onerror = () => toast('读取文件失败', 'error');
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const historyItems = history.map((h) => ({
    id: h.id,
    title: h.birthInfo.name || '未命名命盘',
    subtitle: `${h.birthInfo.gender === 'male' ? '男' : '女'} · ${h.birthInfo.year}-${String(h.birthInfo.month).padStart(2, '0')}-${String(h.birthInfo.day).padStart(2, '0')} ${BRANCHES[h.birthInfo.hour] ?? ''}时`,
    date: new Date(h.createdAt).toLocaleString(),
  }));

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border border-zw-border rounded-lg bg-zw-bg-secondary/50">
        <div className="flex items-center flex-wrap gap-2 md:gap-3">
          <h1 className="text-base font-bold text-zw-text-primary">
            {info.name || '未命名命盘'}
          </h1>
          <span className="text-xs text-zw-text-secondary">
            {dateText} {hourBranch}时 · {genderText}
          </span>
          <span className="px-2 py-0.5 rounded-full text-xs border border-zw-gold/40 bg-zw-gold/10 text-zw-gold">
            {chart.wuxingJuName}
          </span>
          <span className="px-2 py-0.5 rounded-full text-xs border border-zw-border bg-zw-bg-tertiary text-zw-text-secondary">
            虚岁 {virtualAge}岁 · 属{zodiac}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button onClick={() => setShowHistory(true)} disabled={locked} className={btnClass}>
            <ClockIcon className="w-3 h-3" />
            历史
          </button>
          <button onClick={handleSave} disabled={locked} className={btnClass}>
            保存
          </button>
          <button
            onClick={handleFavorite}
            disabled={locked}
            title={isFav ? '取消收藏' : '收藏命盘'}
            className={[
              'flex items-center gap-1 px-2 py-1 rounded-md text-[0.6875rem] font-medium border transition-colors disabled:opacity-50',
              isFav
                ? 'border-zw-gold/60 bg-zw-gold/20 text-zw-gold'
                : 'border-zw-border bg-zw-bg-primary text-zw-text-secondary hover:text-zw-gold hover:border-zw-gold/40',
            ].join(' ')}
          >
            <StarIcon className="w-3 h-3" />
            {isFav ? '已收藏' : '收藏'}
          </button>
          <button onClick={handleReset} disabled={locked} className={btnClass}>
            <RefreshIcon className="w-3 h-3" />
            重起
          </button>
          <button
            onClick={onLockToggle}
            aria-label={locked ? '解锁命盘' : '锁定命盘'}
            className={[btnClass, locked ? 'border-zw-gold/60 text-zw-gold bg-zw-gold/10' : ''].join(' ')}
          >
            {locked ? <LockIcon className="w-3 h-3" /> : <UnlockIcon className="w-3 h-3" />}
          </button>
          <button
            onClick={() => setShowSettings(true)}
            aria-label="命盘设置"
            className={[btnClass, showSettings ? 'border-zw-accent/60 text-zw-accent bg-zw-accent/10' : ''].join(' ')}
          >
            <SettingsIcon className="w-3 h-3" />
          </button>

          <div className="w-px h-4 bg-zw-border mx-0.5" />

          <button onClick={handleExport} title="导出命盘为 JSON 文件" className={btnClass}>
            <DownloadIcon className="w-3 h-3" />
            导出
          </button>
          <button onClick={handleImportClick} title="从 JSON 文件导入命盘" className={btnClass}>
            <UploadIcon className="w-3 h-3" />
            导入
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          {onShare && (
            <button
              onClick={onShare}
              className="flex items-center gap-1 px-2 py-1 rounded-md text-[0.6875rem] font-medium border border-zw-gold/40 bg-zw-gold/10 text-zw-gold hover:bg-zw-gold/20 transition-colors"
            >
              <Share2Icon className="w-3 h-3" />
              分享
            </button>
          )}
        </div>
      </div>

      {showHistory && (
        <HistoryModal
          title="历史命盘"
          items={historyItems}
          onLoad={(id) => {
            const item = history.find((h) => h.id === id);
            if (item) {
              loadChart(item);
              setShowHistory(false);
            }
          }}
          onDelete={removeHistory}
          onClose={() => setShowHistory(false)}
        />
      )}

      {showSettings && (
        <SettingsModal title="命盘设置" onClose={() => setShowSettings(false)}>
          <div className="space-y-2">
            <label className="text-xs text-zw-text-secondary block">排盘流派</label>
            <div className="grid grid-cols-1 gap-1">
              {SCHOOL_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => {
                    setSchool(opt.value);
                    toast(`已切换为${opt.label}`, 'success');
                    setShowSettings(false);
                  }}
                  className={`text-left px-3 py-2 rounded text-xs border ${school === opt.value
                    ? 'bg-zw-accent text-white border-zw-accent'
                    : 'bg-zw-bg-primary text-zw-text-primary border-zw-border hover:bg-zw-bg-tertiary'
                    }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </SettingsModal>
      )}
    </>
  );
}
