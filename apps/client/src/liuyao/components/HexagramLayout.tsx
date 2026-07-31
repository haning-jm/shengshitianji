import { useEffect, useRef } from 'react';
import { DiagramView } from './DiagramView';
import { useHexagramStore } from '@/shared/store/hexagramStore';
import { hexagramCore, getGodEvil } from '@/shared/hexagram';
import { rhythm } from '@/shared/hexagram/consts';
import { Picker } from '@/shared/components/Picker';
import type { SixMemberInfo as CoreSixMemberInfo } from '@/shared/hexagram/core';
import type { SixMemberInfo as GodEvilSixMemberInfo } from '@/shared/hexagram/types';

const YONG_SHEN_OPTIONS = ['兄弟', '子孙', '妻财', '官鬼', '父母'] as const;

// 根据占问主题推断用神（六亲）
function inferSixMemberByTopic(question: string, gender: string): string | undefined {
  const q = question || '';
  if (/事业|官运|工作|升迁|职位|功名/.test(q)) return '官鬼';
  if (/财|钱|生意|买卖|交易|收益|利润/.test(q)) return '妻财';
  if (/婚|情|恋|感情|姻缘|配偶/.test(q)) return gender === 'female' ? '官鬼' : '妻财';
  if (/考|学|书|文|文凭|证书|学业/.test(q)) return '父母';
  if (/子|孕|儿|女|生育/.test(q)) return '子孙';
  if (/兄|弟|姐|妹|朋友|同窗|伙伴/.test(q)) return '兄弟';
  if (/病|疾|健康|身体|医药/.test(q)) return '官鬼';
  if (/官|非|诉讼|纠纷|犯/.test(q)) return '官鬼';
  return undefined;
}

// 把 core.ts 的 SixMemberInfo 适配成 god-evil.ts 所需格式
function adaptForGodEvil(members: CoreSixMemberInfo[]): GodEvilSixMemberInfo[] {
  return members.map((m, i) => ({
    relation: m.sixMember.name,
    earthBranch: m.earthBranch.name,
    heavenStem: m.heavenStem.name,
    element: m.earthBranch.element.name,
    position: i,
  }));
}

// 火珠林古法排盘：本卦 + 变卦 两栏布局
// 卦宫信息在卦名中标注（如"地雷复（坤归魂）"），不单独占一栏
export function HexagramLayout({ isExample }: { isExample?: boolean }) {
  const {
    symbols,
    mainDiagram,
    changedDiagram,
    sixMembers,
    sixGods,
    eachOther,
    decorations,
    godEvils,
    changeMeans,
    nayin,
    auxiliary,
    locked,
    question,
    gender,
    yongShen,
    setYongShen,
    lunarInfo,
  } = useHexagramStore();

  const prevSymbolsRef = useRef(symbols);

  // 自动推断用神：每次起新卦时（symbols变化）自动推断
  useEffect(() => {
    if (symbols.length === 6) {
      const prevSymbols = prevSymbolsRef.current;
      const isNewHexagram = prevSymbols.length !== 6 ||
        prevSymbols.some((s, i) => s !== symbols[i]);
      if (isNewHexagram) {
        const inferred = inferSixMemberByTopic(question, gender);
        setYongShen(inferred || null);
      }
      prevSymbolsRef.current = [...symbols];
    }
  }, [symbols, question, gender, setYongShen]);

  if (!mainDiagram || symbols.length !== 6) {
    return null;
  }

  // 变卦的六亲按本卦卦宫五行计算（火珠林法：变卦六亲随本宫）
  const changedSymbols = hexagramCore.changeDiagram(symbols);
  const changedSixMembers = changedDiagram
    ? hexagramCore.getSixMembers(changedDiagram, mainDiagram.host.element)
    : undefined;

  // 变卦纳音
  const changedNayin = changedSixMembers
    ? changedSixMembers.map(m => {
        const key = `${m.heavenStem.name}${m.earthBranch.name}`;
        return rhythm[key] || '';
      })
    : undefined;

  // 变卦神煞（按变卦各爻地支重新计算）
  const changedGodEvils = changedSixMembers && lunarInfo
    ? getGodEvil(
        adaptForGodEvil(changedSixMembers),
        lunarInfo.monthBranch,
        lunarInfo.dayBranch,
        lunarInfo.year.charAt(1),
        lunarInfo.time.charAt(1),
        (() => {
          const raw = changedDiagram ? hexagramCore.getEachOther(changedDiagram) : null;
          return raw ? raw.each : 0;
        })(),
        lunarInfo.day.charAt(0)
      )
    : undefined;

  return (
    <div className="flex flex-col gap-1">
      {/* 用神选择栏 */}
      <div className="flex items-center gap-1.5 px-1 shrink-0 flex-wrap">
        <span className="text-[0.625rem] text-zw-text-tertiary shrink-0">用神</span>
        <Picker
          value={yongShen || ''}
          onChange={(v) => setYongShen(v || null)}
          options={[
            { value: '', label: '自动推断' },
            ...YONG_SHEN_OPTIONS.map((opt) => ({ value: opt, label: opt })),
          ]}
          placeholder="用神"
          disabled={locked}
          className="w-44"
        />
        {yongShen && (
          <span className="text-[0.625rem] text-zw-gold">
            {getYongShenLabel(yongShen)}
          </span>
        )}
        {!yongShen && question && (
          <span className="text-[0.625rem] text-zw-text-tertiary">
            （未推断出用神，请手动选择）
          </span>
        )}
        {isExample && (
          <span className="text-[0.5625rem] text-zw-gold">示例卦</span>
        )}
      </div>

      <div className="flex gap-2 min-h-[300px]">
        {/* 本卦 */}
        <DiagramView
          title={`本卦 · ${hexagramCore.getDiagramName(mainDiagram)}`}
          symbols={symbols}
          sixMembers={sixMembers}
          sixGods={sixGods}
          eachOther={eachOther || undefined}
          decorations={decorations}
          godEvils={godEvils}
          nayin={nayin}
          editable={!locked}
          showAuxiliary={auxiliary}
          highlight
          yongShen={yongShen}
        />

        {/* 变卦 */}
        <DiagramView
          title={`变卦 · ${changedDiagram ? hexagramCore.getDiagramName(changedDiagram) : '未知'}`}
          symbols={changedSymbols}
          sixMembers={changedSixMembers}
          sixGods={undefined}
          eachOther={(() => {
            const raw = changedDiagram ? hexagramCore.getEachOther(changedDiagram) : null;
            return raw ? { world: raw.each, response: raw.other } : undefined;
          })()}
          godEvils={changedGodEvils}
          nayin={changedNayin}
          changeMeans={changeMeans}
          showAuxiliary={auxiliary}
          yongShen={yongShen}
        />
      </div>

    </div>
  );
}

function getYongShenLabel(yongShen: string): string {
  const map: Record<string, string> = {
    '兄弟': '兄弟爻 — 同辈、朋友、竞争',
    '子孙': '子孙爻 — 子女、晚辈、解忧',
    '妻财': '妻财爻 — 财运、妻妾、财物',
    '官鬼': '官鬼爻 — 事业、官运、疾病',
    '父母': '父母爻 — 文书、学业、长辈',
  };
  return map[yongShen] || yongShen;
}