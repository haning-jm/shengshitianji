import { useState, useEffect } from 'react';
import { useHexagramStore } from '@/shared/store/hexagramStore';
import { getLunarInfo } from '@/shared/hexagram/lunar';

interface TimeSelectorProps {
  mode: 'hexagram' | 'meihua';
  locked: boolean;
}

export function TimeSelector({ mode, locked }: TimeSelectorProps) {
  const { owner, gender, setOwner, setGender } = useHexagramStore();
  const [now, setNow] = useState(new Date());

  // 实时更新当前时间（数字时钟），分钟级刷新即可，避免了每秒进行重型农历计算
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  // 实时计算四柱
  const lunarInfo = getLunarInfo(now);
  const timeStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

  return (
    <div className="bg-zw-bg-secondary rounded-lg p-2">
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-[0.625rem] text-zw-text-tertiary shrink-0">卦主</span>
        <input
          type="text"
          value={owner}
          onChange={e => setOwner(e.target.value)}
          maxLength={10}
          disabled={locked}
          className="w-16 bg-zw-bg-primary border border-zw-border rounded px-1.5 py-1 text-[0.625rem] text-zw-text-primary disabled:opacity-50"
          placeholder="卦主"
        />
        <span className="text-[0.625rem] px-1.5 py-0.5 rounded bg-zw-bg-primary text-zw-text-secondary tabular-nums">
          {timeStr}
        </span>
        <span className="text-[0.625rem] px-1.5 py-0.5 rounded bg-zw-bg-primary text-zw-gold">
          月令:{lunarInfo.monthBranch}
        </span>
        <span className="text-[0.625rem] px-1.5 py-0.5 rounded bg-zw-bg-primary text-zw-gold">
          日建:{lunarInfo.dayBranch}
        </span>
        {mode === 'hexagram' && (
          <>
            <div className="flex items-center gap-0.5">
              <span className="text-[0.625rem] text-zw-text-tertiary">性别</span>
              <div className="flex rounded border border-zw-border p-0.5">
                <button
                  type="button"
                  onClick={() => setGender('male')}
                  disabled={locked}
                  className={`px-1.5 py-0.5 text-[0.625rem] rounded-sm transition-colors ${gender === 'male' ? 'bg-zw-accent text-white' : 'text-zw-text-secondary'}`}
                >
                  男
                </button>
                <button
                  type="button"
                  onClick={() => setGender('female')}
                  disabled={locked}
                  className={`px-1.5 py-0.5 text-[0.625rem] rounded-sm transition-colors ${gender === 'female' ? 'bg-zw-accent text-white' : 'text-zw-text-secondary'}`}
                >
                  女
                </button>
              </div>
            </div>
            <span className="text-[0.625rem] px-1.5 py-0.5 rounded bg-zw-bg-primary text-zw-danger">
              空亡:{lunarInfo.deadBranches.join('')}
            </span>
          </>
        )}
        <span className="text-[0.625rem] px-1.5 py-0.5 rounded bg-zw-bg-primary text-zw-text-tertiary">
          四柱:{lunarInfo.year} {lunarInfo.month} {lunarInfo.day} {lunarInfo.time}
        </span>
      </div>
    </div>
  );
}
