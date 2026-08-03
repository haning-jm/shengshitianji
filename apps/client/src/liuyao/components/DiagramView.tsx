import { clsx } from 'clsx';
import { DiagramRow } from './DiagramRow';
import { IS_NATIVE_PHONE } from '@/shared/utils/viewport';
import type { SixMemberInfo } from '@/shared/hexagram/core';
import type {
  GodEvilResult,
  ChangeMeanResult,
  AuxiliaryConfig,
  EachOther,
} from '@/shared/hexagram/types';

interface DiagramViewProps {
  title: string;
  symbols: number[];
  sixMembers?: SixMemberInfo[];
  sixGods?: string[];
  eachOther?: EachOther;
  decorations?: string[];
  godEvils?: GodEvilResult[][];
  changeMeans?: ChangeMeanResult[];
  nayin?: string[];
  editable?: boolean;
  onSymbolChange?: (index: number, value: number) => void;
  showAuxiliary?: AuxiliaryConfig;
  highlight?: boolean;
  yongShen?: string | null;
}

export function DiagramView({
  title,
  symbols,
  sixMembers,
  sixGods,
  eachOther,
  decorations,
  godEvils,
  changeMeans,
  nayin,
  editable = false,
  onSymbolChange,
  showAuxiliary,
  highlight = false,
  yongShen,
}: DiagramViewProps) {
  const aux: AuxiliaryConfig = showAuxiliary || {
    showGodEvil: true,
    showWangshuai: false,
    showNayin: false,
    showSixGod: true,
    showSixMember: true,
    showHighlight: true,
  };

  // 从上爻到初爻倒序展示
  const reversedSymbols = [...symbols].reverse();

  return (
    <div className={clsx(
      'flex-1 flex flex-col rounded border p-1.5 min-w-0',
      !IS_NATIVE_PHONE && 'lg:aspect-square',
      highlight ? 'border-zw-gold bg-zw-bg-secondary' : 'border-zw-border bg-zw-bg-secondary'
    )}>
      <div className="text-center text-[0.625rem] font-bold text-zw-gold mb-1 shrink-0">{title}</div>
      <div className="flex flex-col flex-1 min-h-0">
        {reversedSymbols.map((symbol, revIndex) => {
          const position = 5 - revIndex; // 实际爻位
          const sixMember = sixMembers?.[position];
          const sixGod = sixGods?.[position];
          const decoration = decorations?.[position];
          const branchGodEvils = godEvils?.[position];
          const isWorld = eachOther?.world === position;
          const isResponse = eachOther?.response === position;

          return (
            <DiagramRow
              key={position}
              position={position}
              symbol={symbol}
              sixMember={sixMember}
              sixGod={sixGod}
              isWorld={isWorld}
              isResponse={isResponse}
              decoration={decoration}
              godEvils={branchGodEvils}
              nayin={nayin?.[position]}
              showSixGod={aux.showSixGod}
              showSixMember={aux.showSixMember}
              showGodEvil={aux.showGodEvil}
              showNayin={aux.showNayin}
              editable={editable}
              onSymbolChange={onSymbolChange ? (value) => onSymbolChange(position, value) : undefined}
              isYongShen={!!yongShen && sixMember?.sixMember?.name === yongShen}
            />
          );
        })}
      </div>
      {changeMeans && changeMeans.length > 0 && (
        <div className="mt-1 text-center text-[0.5625rem] text-zw-gold shrink-0">
          动爻: {changeMeans.map(c => c.meaning).join(' · ')}
        </div>
      )}
    </div>
  );
}
