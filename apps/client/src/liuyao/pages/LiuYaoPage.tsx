import { useEffect, useRef, useState } from 'react';
import { HexToolbar } from '@/liuyao/components/HexToolbar';
import { TimeSelector } from '@/liuyao/components/TimeSelector';
import { DivineInput } from '@/liuyao/components/DivineInput';
import { HexagramLayout } from '@/liuyao/components/HexagramLayout';
import { GodEvilBar } from '@/liuyao/components/GodEvilBar';
import { GuaLiGuanLi } from '@/liuyao/components/GuaLiGuanLi';
import { LiuyaoAIChat } from '@/liuyao/components/LiuyaoAIChat';
import type { AIChatHandle } from '@/shared/components/AIChat';
import { useHexagramStore } from '@/shared/store/hexagramStore';

const EXAMPLE_SYMBOLS = [7, 8, 7, 6, 9, 8];

export function LiuYaoPage() {
  const mainDiagram = useHexagramStore((s) => s.mainDiagram);
  const symbols = useHexagramStore((s) => s.symbols);
  const divine = useHexagramStore((s) => s.divine);
  const godEvils = useHexagramStore((s) => s.godEvils);
  const sixMembers = useHexagramStore((s) => s.sixMembers);
  const resultRef = useRef<HTMLDivElement>(null);
  const initRef = useRef(false);
  // 右栏 AI 解读的命令式接口：起卦成功后自动触发解读（问题来自起卦区"所问何事"输入框）
  const chatRef = useRef<AIChatHandle>(null);

  // 是否为示例卦
  const isExample =
    symbols.length === 6 &&
    EXAMPLE_SYMBOLS.every((s, i) => s === symbols[i]);

  // 默认显示示例卦
  useEffect(() => {
    if (!initRef.current) {
      initRef.current = true;
      if (!mainDiagram) {
        divine(EXAMPLE_SYMBOLS, 'coin');
      }
    }
  }, [mainDiagram, divine]);

  useEffect(() => {
    if (mainDiagram && resultRef.current) {
      resultRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [mainDiagram]);

  return (
    <HexToolbar title="六爻纳甲" pageType="liuyao">
      {({ showRecords, locked, closeRecords }) =>
        showRecords ? (
          <GuaLiGuanLi pageType="liuyao" onLoad={closeRecords} />
        ) : (
          <div className="flex flex-col lg:flex-row gap-2 h-full">
            <div className="w-full lg:w-1/2 flex flex-col gap-0.5 min-w-0 overflow-y-auto">
              <TimeSelector mode="hexagram" locked={locked} />
              <DivineInput
                mode="hexagram"
                locked={locked}
                // 起卦成功后自动触发 AI 解读；延迟提交：让 AIChat 的 refreshKey→reset
                // effect 先清空旧解读再启动新流，避免 reset 把刚启动的解读 abort 掉
                onDivined={(q) => setTimeout(() => chatRef.current?.submit(q), 100)}
              />
              <div ref={resultRef} className="flex flex-col">
                <HexagramLayout isExample={isExample} />
              </div>
              <div className="shrink-0">
                <GodEvilBar godEvils={godEvils} sixMembers={sixMembers} />
              </div>
              <ManualGuide />
            </div>
            <div className="w-full lg:w-1/2 min-w-0">
              <LiuyaoAIChat ref={chatRef} />
            </div>
          </div>
        )
      }
    </HexToolbar>
  );
}

function ManualGuide() {
  const [expanded, setExpanded] = useState(true);
  const items = [
    { label: '三个背（老阳）', value: '9', desc: '阳爻，动而变阴' },
    { label: '两个字一个背（少阳）', value: '7', desc: '阳爻，不变' },
    { label: '一个字两个背（少阴）', value: '8', desc: '阴爻，不变' },
    { label: '三个字（老阴）', value: '6', desc: '阴爻，动而变阳' },
  ];

  return (
    <div className="shrink-0 rounded-lg border border-zw-border bg-zw-bg-secondary p-1 text-[0.5625rem]">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-1 w-full text-left"
      >
        <span className="font-bold text-zw-gold">手动起卦方法</span>
        <span className="text-zw-text-tertiary text-[0.5rem]">{expanded ? '收起' : '展开'}</span>
      </button>
      {expanded && (
        <div className="grid grid-cols-2 gap-0.5 mt-0.5">
          {items.map((item) => (
            <div key={item.value} className="flex items-center gap-1">
              <span className="inline-flex items-center justify-center w-4 h-4 rounded bg-zw-bg-primary border border-zw-border text-zw-gold font-bold text-[0.5rem]">
                {item.value}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-zw-text-primary truncate">{item.label}</p>
                <p className="text-zw-text-tertiary text-[0.5rem]">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
