import { useState } from 'react';
import { useHexagramStore } from '@/store/hexagramStore';
import { hexagramCore } from '@/core/hexagram';
import { MEIHUA_METHOD_REGISTRY } from '@/core/meihua';
import type { MeiHuaMethodId } from '@/core/meihua';
import { getLunarInfo } from '@/core/hexagram/lunar';
import {
  DIRECTION_TO_TRIGRAM,
  IDENTITY_TO_TRIGRAM,
  STATIC_OBJECT_TO_TRIGRAM,
  COLOR_TO_TRIGRAM,
  ACTION_TO_TRIGRAM,
} from '@/core/meihua/foundation/constants';

interface DivineInputProps {
  mode: 'hexagram' | 'meihua';
  locked: boolean;
}

type ActiveMethod = MeiHuaMethodId | 'coin';

export function DivineInput({ mode, locked }: DivineInputProps) {
  const { divine, divineMeiHua, setCurrentMeihuaMethod } = useHexagramStore();
  const [activeMethod, setActiveMethod] = useState<ActiveMethod>(
    mode === 'hexagram' ? 'coin' : 'year-month-time'
  );
  const [error, setError] = useState<string | null>(null);

  // 铜钱起卦：手动输入爻结果
  const [coinValues, setCoinValues] = useState<(number | null)[]>([null, null, null, null, null, null]);

  const setCoinValue = (index: number, value: number | null) => {
    const newValues = [...coinValues];
    newValues[index] = value;
    setCoinValues(newValues);
  };

  const handleCoinDivine = () => {
    const valid = coinValues.every(v => v !== null);
    if (!valid) return;
    divine(coinValues as number[], 'coin');
  };

  const handleRandomCoin = () => {
    const symbols = hexagramCore.randomSymbols('hexagram');
    setCoinValues(symbols);
    divine(symbols, 'coin');
  };

  // 新方法：调用 divineMeiHua
  const handleNewDivine = (methodId: MeiHuaMethodId, params: any) => {
    setError(null);
    try {
      divineMeiHua(methodId, params);
    } catch (e) {
      setError(e instanceof Error ? e.message : '起卦失败');
    }
  };

  const [plumNumbers, setPlumNumbers] = useState<string[]>(['', '', '']);
  const [singleNumber, setSingleNumber] = useState<string>('');

  // 新方法输入状态
  const [birthDate, setBirthDate] = useState<string>('');
  const [birthTime, setBirthTime] = useState<string>('12:00');
  const [extObjText, setExtObjText] = useState<string>('');
  const [singleChar, setSingleChar] = useState<string>('');
  const [multiCharText, setMultiCharText] = useState<string>('');
  const [staticObj, setStaticObj] = useState<string>('');
  const [staticDir, setStaticDir] = useState<string>('');
  const [visitorIdentity, setVisitorIdentity] = useState<string>('');
  const [visitorDir, setVisitorDir] = useState<string>('');
  const [soundCount, setSoundCount] = useState<string>('');
  const [colorVal, setColorVal] = useState<string>('');
  const [actionVal, setActionVal] = useState<string>('');

  // 获取当前时辰数
  const getCurrentTimeNum = () => {
    const now = new Date();
    const lunarInfo = getLunarInfo(now);
    return lunarInfo.timeNum;
  };

  // 旧方法：单数起卦
  const handleSingleNumberDivine = () => {
    const trimmed = singleNumber.trim();
    if (!trimmed) { setError('请输入数字'); return; }
    const num = parseInt(trimmed);
    if (isNaN(num) || num <= 0) { setError('请输入有效正整数'); return; }
    setError(null);
    handleNewDivine('single-number', { numbers: [num], hourBranchNum: getCurrentTimeNum() });
  };

  // 新方法：年月日时起卦
  const handleDateTimeDivine = () => {
    const now = new Date();
    const lunarInfo = getLunarInfo(now);
    handleNewDivine('year-month-time', {
      yearBranchNum: lunarInfo.yearBranchNum,
      monthNum: lunarInfo.monthNum,
      dayNum: lunarInfo.dayNum,
      hourBranchNum: lunarInfo.timeNum,
    });
  };

  // 新方法：终身生辰卦
  const handleBirthDivine = () => {
    if (!birthDate) { setError('请选择出生日期'); return; }
    const dateStr = `${birthDate}T${birthTime}:00`;
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) { setError('日期或时间无效'); return; }
    const lunarInfo = getLunarInfo(date);
    setError(null);
    handleNewDivine('lifetime-birth', {
      yearBranchNum: lunarInfo.yearBranchNum,
      monthNum: lunarInfo.monthNum,
      dayNum: lunarInfo.dayNum,
      hourBranchNum: lunarInfo.timeNum,
      isLifetime: true,
    });
  };

  // 新方法：两数起卦
  const handleTwoNumberDivine = () => {
    const inputs = plumNumbers.slice(0, 2);
    for (let i = 0; i < inputs.length; i++) {
      const trimmed = inputs[i].trim();
      if (!trimmed) { setError(['上卦数', '下卦数'][i] + '不能为空'); return; }
      const num = parseInt(trimmed);
      if (isNaN(num) || num <= 0) { setError(['上卦数', '下卦数'][i] + '必须为正整数'); return; }
    }
    setError(null);
    handleNewDivine('two-number', { numbers: inputs.map(n => parseInt(n)) });
  };

  // 新方法：三数起卦
  const handleThreeNumberDivine = () => {
    const labels = ['上卦数', '下卦数', '动爻数'];
    for (let i = 0; i < plumNumbers.length; i++) {
      const trimmed = plumNumbers[i].trim();
      if (!trimmed) { setError(labels[i] + '不能为空'); return; }
      const num = parseInt(trimmed);
      if (isNaN(num) || num <= 0) { setError(labels[i] + '必须为正整数'); return; }
    }
    setError(null);
    handleNewDivine('three-number', { numbers: plumNumbers.map(n => parseInt(n)) });
  };

  // 新方法：外物取数
  const handleExtObjDivine = () => {
    const trimmed = extObjText.trim();
    if (!trimmed) { setError('请输入页码/车牌/手机号'); return; }
    const nums = trimmed.replace(/[^0-9]/g, '').split('').map(Number).filter(n => !isNaN(n));
    if (nums.length < 2) { setError('至少需要两个数字'); return; }
    setError(null);
    handleNewDivine('external-object', { numbers: nums.slice(0, 3) });
  };

  // 新方法：单字笔画
  const handleSingleCharDivine = () => {
    const trimmed = singleChar.trim();
    if (!trimmed || trimmed.length === 0) { setError('请输入一个汉字'); return; }
    setError(null);
    handleNewDivine('single-character', { text: trimmed, isSingleChar: true });
  };

  // 新方法：多字分段
  const handleMultiCharDivine = () => {
    const trimmed = multiCharText.trim();
    if (!trimmed) { setError('请输入文字'); return; }
    const count = [...trimmed].filter((c) => c.trim()).length;
    if (count === 0) { setError('请输入有效文字'); return; }
    setError(null);
    handleNewDivine('multi-character', { text: trimmed });
  };

  // 新方法：静物起卦
  const handleStaticObjDivine = () => {
    if (!staticObj) { setError('请选择物体类型'); return; }
    if (!staticDir) { setError('请选择方位'); return; }
    setError(null);
    handleNewDivine('static-object', { objectType: staticObj, direction: staticDir, hourBranchNum: getCurrentTimeNum() });
  };

  // 新方法：来人身份
  const handleVisitorDivine = () => {
    if (!visitorIdentity) { setError('请选择身份'); return; }
    if (!visitorDir) { setError('请选择方位'); return; }
    setError(null);
    handleNewDivine('visitor-identity', { identity: visitorIdentity, direction: visitorDir, hourBranchNum: getCurrentTimeNum() });
  };

  // 新方法：声音起卦
  const handleSoundDivine = () => {
    const trimmed = soundCount.trim();
    if (!trimmed) { setError('请输入声音次数'); return; }
    const num = parseInt(trimmed);
    if (isNaN(num) || num <= 0) { setError('请输入有效正整数'); return; }
    setError(null);
    handleNewDivine('sound', { soundCount: num, hourBranchNum: getCurrentTimeNum() });
  };

  // 新方法：颜色动作
  const handleColorActionDivine = () => {
    if (!colorVal) { setError('请选择颜色'); return; }
    if (!actionVal) { setError('请选择动作'); return; }
    setError(null);
    handleNewDivine('color-action', { color: colorVal, action: actionVal, hourBranchNum: getCurrentTimeNum() });
  };

  // 方向选项
  const DIRECTIONS = Object.keys(DIRECTION_TO_TRIGRAM);
  const IDENTITIES = Object.keys(IDENTITY_TO_TRIGRAM);
  const STATIC_OBJECTS = Object.keys(STATIC_OBJECT_TO_TRIGRAM);
  const COLORS = Object.keys(COLOR_TO_TRIGRAM);
  const ACTIONS = Object.keys(ACTION_TO_TRIGRAM);

  const methodHandlers: Record<string, { handler: () => void; label: string }> = {
    'year-month-time': { handler: handleDateTimeDivine, label: '起卦' },
    'lifetime-birth': { handler: handleBirthDivine, label: '起终身卦' },
    'single-number': { handler: handleSingleNumberDivine, label: '起卦' },
    'two-number': { handler: handleTwoNumberDivine, label: '起卦' },
    'three-number': { handler: handleThreeNumberDivine, label: '起卦' },
    'external-object': { handler: handleExtObjDivine, label: '起卦' },
    'single-character': { handler: handleSingleCharDivine, label: '起卦' },
    'multi-character': { handler: handleMultiCharDivine, label: '起卦' },
    'static-object': { handler: handleStaticObjDivine, label: '起卦' },
    'visitor-identity': { handler: handleVisitorDivine, label: '起卦' },
    'sound': { handler: handleSoundDivine, label: '起卦' },
    'color-action': { handler: handleColorActionDivine, label: '起卦' },
  };

  return (
    <div className="bg-zw-bg-secondary rounded-lg p-3 space-y-2">
      {mode === 'meihua' ? (
        <div className="flex items-center gap-2">
          <select
            value={activeMethod}
            onChange={e => { const m = e.target.value as ActiveMethod; setActiveMethod(m); setError(null); setCurrentMeihuaMethod(m as MeiHuaMethodId); }}
            disabled={locked}
            className="bg-zw-bg-primary border border-zw-border rounded px-2 py-1.5 text-xs text-zw-text-primary disabled:opacity-50 shrink-0 w-24"
          >
            {MEIHUA_METHOD_REGISTRY.map(m => (
              <option key={m.id} value={m.id}>{m.label}</option>
            ))}
          </select>

          <div className="flex-1 min-w-0">
            {error && (
              <div className="mb-1 p-1 rounded bg-zw-danger/10 text-zw-danger text-[10px]">{error}</div>
            )}

            {/* === 时间起卦 === */}
            {activeMethod === 'year-month-time' && (
              <span className="text-[10px] text-zw-text-tertiary">以当前时间年月日时起卦</span>
            )}

            {activeMethod === 'lifetime-birth' && (
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={birthDate}
                  onChange={e => setBirthDate(e.target.value)}
                  disabled={locked}
                  className="flex-1 bg-zw-bg-primary border border-zw-border rounded px-2 py-1.5 text-xs text-zw-text-primary disabled:opacity-50"
                />
                <input
                  type="time"
                  value={birthTime}
                  onChange={e => setBirthTime(e.target.value)}
                  disabled={locked}
                  className="w-24 bg-zw-bg-primary border border-zw-border rounded px-2 py-1.5 text-xs text-zw-text-primary disabled:opacity-50"
                />
              </div>
            )}

            {/* === 数字起卦 === */}
            {activeMethod === 'single-number' && (
              <input
                type="number"
                value={singleNumber}
                onChange={e => setSingleNumber(e.target.value)}
                disabled={locked}
                placeholder="输入任意数字"
                className="w-full bg-zw-bg-primary border border-zw-border rounded px-2 py-1.5 text-xs text-center text-zw-text-primary disabled:opacity-50"
              />
            )}

            {activeMethod === 'two-number' && (
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-zw-text-tertiary shrink-0">上卦</span>
                <input
                  type="number"
                  value={plumNumbers[0]}
                  onChange={e => { const n = [...plumNumbers]; n[0] = e.target.value; setPlumNumbers(n); }}
                  disabled={locked}
                  className="w-16 bg-zw-bg-primary border border-zw-border rounded px-1.5 py-1 text-xs text-center text-zw-text-primary disabled:opacity-50"
                />
                <span className="text-[10px] text-zw-text-tertiary shrink-0">下卦</span>
                <input
                  type="number"
                  value={plumNumbers[1]}
                  onChange={e => { const n = [...plumNumbers]; n[1] = e.target.value; setPlumNumbers(n); }}
                  disabled={locked}
                  className="w-16 bg-zw-bg-primary border border-zw-border rounded px-1.5 py-1 text-xs text-center text-zw-text-primary disabled:opacity-50"
                />
              </div>
            )}

            {activeMethod === 'three-number' && (
              <div className="flex items-center gap-1.5">
                {plumNumbers.map((n, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <span className="text-[10px] text-zw-text-tertiary shrink-0">{['上卦', '下卦', '动爻'][i]}</span>
                    <input
                      type="number"
                      value={n}
                      onChange={e => { const ns = [...plumNumbers]; ns[i] = e.target.value; setPlumNumbers(ns); }}
                      disabled={locked}
                      className="w-14 bg-zw-bg-primary border border-zw-border rounded px-1.5 py-1 text-xs text-center text-zw-text-primary disabled:opacity-50"
                    />
                  </div>
                ))}
              </div>
            )}

            {activeMethod === 'external-object' && (
              <input
                type="text"
                value={extObjText}
                onChange={e => setExtObjText(e.target.value)}
                disabled={locked}
                placeholder="页码/车牌/手机号"
                className="w-full bg-zw-bg-primary border border-zw-border rounded px-2 py-1.5 text-xs text-zw-text-primary disabled:opacity-50"
              />
            )}

            {/* === 文字起卦 === */}
            {activeMethod === 'single-character' && (
              <input
                type="text"
                value={singleChar}
                onChange={e => setSingleChar(e.target.value)}
                disabled={locked}
                maxLength={1}
                placeholder="输入一个汉字"
                className="w-full bg-zw-bg-primary border border-zw-border rounded px-2 py-1.5 text-xs text-center text-zw-text-primary disabled:opacity-50"
              />
            )}

            {activeMethod === 'multi-character' && (
              <input
                type="text"
                value={multiCharText}
                onChange={e => setMultiCharText(e.target.value)}
                disabled={locked}
                placeholder="输入一段文字..."
                className="w-full bg-zw-bg-primary border border-zw-border rounded px-2 py-1.5 text-xs text-zw-text-primary disabled:opacity-50"
              />
            )}

            {/* === 物象外应 === */}
            {activeMethod === 'static-object' && (
              <div className="flex items-center gap-1.5">
                <select value={staticObj} onChange={e => setStaticObj(e.target.value)} disabled={locked}
                  className="flex-1 bg-zw-bg-primary border border-zw-border rounded px-1.5 py-1 text-xs text-zw-text-primary disabled:opacity-50">
                  <option value="">物体</option>
                  {STATIC_OBJECTS.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
                <select value={staticDir} onChange={e => setStaticDir(e.target.value)} disabled={locked}
                  className="flex-1 bg-zw-bg-primary border border-zw-border rounded px-1.5 py-1 text-xs text-zw-text-primary disabled:opacity-50">
                  <option value="">方位</option>
                  {DIRECTIONS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
            )}

            {activeMethod === 'visitor-identity' && (
              <div className="flex items-center gap-1.5">
                <select value={visitorIdentity} onChange={e => setVisitorIdentity(e.target.value)} disabled={locked}
                  className="flex-1 bg-zw-bg-primary border border-zw-border rounded px-1.5 py-1 text-xs text-zw-text-primary disabled:opacity-50">
                  <option value="">身份</option>
                  {IDENTITIES.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
                <select value={visitorDir} onChange={e => setVisitorDir(e.target.value)} disabled={locked}
                  className="flex-1 bg-zw-bg-primary border border-zw-border rounded px-1.5 py-1 text-xs text-zw-text-primary disabled:opacity-50">
                  <option value="">方位</option>
                  {DIRECTIONS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
            )}

            {activeMethod === 'sound' && (
              <input
                type="number"
                value={soundCount}
                onChange={e => setSoundCount(e.target.value)}
                disabled={locked}
                placeholder="声音次数"
                className="w-full bg-zw-bg-primary border border-zw-border rounded px-2 py-1.5 text-xs text-center text-zw-text-primary disabled:opacity-50"
              />
            )}

            {activeMethod === 'color-action' && (
              <div className="flex items-center gap-1.5">
                <select value={colorVal} onChange={e => setColorVal(e.target.value)} disabled={locked}
                  className="flex-1 bg-zw-bg-primary border border-zw-border rounded px-1.5 py-1 text-xs text-zw-text-primary disabled:opacity-50">
                  <option value="">颜色</option>
                  {COLORS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <select value={actionVal} onChange={e => setActionVal(e.target.value)} disabled={locked}
                  className="flex-1 bg-zw-bg-primary border border-zw-border rounded px-1.5 py-1 text-xs text-zw-text-primary disabled:opacity-50">
                  <option value="">动作</option>
                  {ACTIONS.map(a => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
            )}
          </div>

          <button
            onClick={methodHandlers[activeMethod]?.handler}
            disabled={locked}
            className="shrink-0 px-4 py-1.5 bg-zw-accent text-white rounded text-xs hover:bg-zw-accent/80 disabled:opacity-50"
          >
            {methodHandlers[activeMethod]?.label || '起卦'}
          </button>
        </div>
      ) : (
        /* 六爻铜钱起卦 */
        <div>
          {error && (
            <div className="mb-2 p-2 rounded bg-zw-danger/10 text-zw-danger text-[11px]">{error}</div>
          )}
          {activeMethod === 'coin' && (
            <div className="space-y-2">
              <div className="grid grid-cols-6 gap-1">
                {coinValues.map((val, i) => {
                  const label = ['初', '二', '三', '四', '五', '上'][i];
                  return (
                    <div key={i} className="flex flex-col items-center gap-0.5">
                      <span className="text-[10px] text-zw-text-tertiary">{label}</span>
                      <select
                        value={val === null ? '' : String(val)}
                        onChange={e => {
                          const v = e.target.value === '' ? null : parseInt(e.target.value);
                          setCoinValue(i, v);
                        }}
                        disabled={locked}
                        className="w-full bg-zw-bg-primary border border-zw-border rounded px-0.5 py-1 text-xs text-center text-zw-text-primary disabled:opacity-50"
                      >
                        <option value="">--</option>
                        <option value="6">老阴 ×</option>
                        <option value="7">少阳 —</option>
                        <option value="8">少阴 - -</option>
                        <option value="9">老阳 ○</option>
                      </select>
                    </div>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleCoinDivine}
                  disabled={locked || !coinValues.every(v => v !== null)}
                  className="flex-1 py-2 bg-zw-accent text-white rounded text-xs hover:bg-zw-accent/80 disabled:opacity-50"
                >
                  起卦
                </button>
                <button
                  onClick={handleRandomCoin}
                  disabled={locked}
                  className="flex-1 py-2 bg-zw-bg-primary border border-zw-border rounded text-xs text-zw-text-secondary hover:bg-zw-border disabled:opacity-50"
                >
                  随机掷币
                </button>
              </div>
              <p className="text-[10px] text-zw-text-tertiary">
                火珠林法：从下往上依次选择每爻的铜钱结果。老阴× 少阳— 少阴- - 老阳○
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}