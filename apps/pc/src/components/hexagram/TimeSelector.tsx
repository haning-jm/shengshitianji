import { useState, useEffect } from 'react';
import { useHexagramStore } from '@/store/hexagramStore';
import { getLunarInfo } from '@/core/hexagram/lunar';
import type { LunarInfo } from '@/core/hexagram/types';

interface TimeSelectorProps {
  mode: 'hexagram' | 'meihua';
  locked: boolean;
}

export function TimeSelector({ mode, locked }: TimeSelectorProps) {
  const { lunarInfo, divinationDate, owner, gender, setOwner, setGender } = useHexagramStore();
  const [dateStr, setDateStr] = useState('');
  const [localLunarInfo, setLocalLunarInfo] = useState<LunarInfo | null>(null);

  useEffect(() => {
    if (divinationDate) {
      const d = new Date(divinationDate);
      const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
      setDateStr(local.toISOString().slice(0, 16));
    } else {
      const now = new Date();
      const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
      setDateStr(local.toISOString().slice(0, 16));
    }
  }, [divinationDate]);

  // 根据当前选择日期实时计算四柱
  useEffect(() => {
    if (!dateStr) return;
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return;
    setLocalLunarInfo(getLunarInfo(d));
  }, [dateStr]);

  const displayLunarInfo = lunarInfo || localLunarInfo;

  return (
    <div className="bg-zw-bg-secondary rounded-lg p-3">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs text-zw-text-tertiary shrink-0">卦主</span>
        <input
          type="text"
          value={owner}
          onChange={e => setOwner(e.target.value)}
          maxLength={10}
          disabled={locked}
          className="w-20 bg-zw-bg-primary border border-zw-border rounded px-2 py-1 text-xs text-zw-text-primary disabled:opacity-50"
          placeholder="卦主"
        />
        <input
          type="datetime-local"
          value={dateStr}
          disabled={locked}
          className="bg-zw-bg-primary border border-zw-border rounded px-2 py-1 text-xs text-zw-text-primary disabled:opacity-50"
        />
        {displayLunarInfo && (
          <>
            <span className="text-xs px-2 py-0.5 rounded bg-zw-bg-primary text-zw-gold">
              月令: {displayLunarInfo.monthBranch}
            </span>
            <span className="text-xs px-2 py-0.5 rounded bg-zw-bg-primary text-zw-gold">
              日建: {displayLunarInfo.dayBranch}
            </span>
            {mode === 'hexagram' && (
              <>
                <div className="flex items-center gap-1">
                  <span className="text-xs text-zw-text-tertiary">性别</span>
                  <label className="text-xs text-zw-text-secondary cursor-pointer">
                    <input
                      type="radio"
                      name="gender"
                      value="male"
                      checked={gender === 'male'}
                      onChange={() => setGender('male')}
                      disabled={locked}
                      className="mr-0.5"
                    />
                    男
                  </label>
                  <label className="text-xs text-zw-text-secondary cursor-pointer">
                    <input
                      type="radio"
                      name="gender"
                      value="female"
                      checked={gender === 'female'}
                      onChange={() => setGender('female')}
                      disabled={locked}
                      className="mr-0.5"
                    />
                    女
                  </label>
                </div>
                <span className="text-xs px-2 py-0.5 rounded bg-zw-bg-primary text-zw-danger">
                  空亡: {displayLunarInfo.deadBranches.join('')}
                </span>
              </>
            )}
            <span className="text-xs px-2 py-0.5 rounded bg-zw-bg-primary text-zw-text-tertiary">
              四柱: {displayLunarInfo.year} {displayLunarInfo.month} {displayLunarInfo.day} {displayLunarInfo.time}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
