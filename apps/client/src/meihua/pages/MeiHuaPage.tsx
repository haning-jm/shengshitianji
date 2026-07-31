import { useEffect, useRef } from 'react';
import { HexToolbar } from '@/liuyao/components/HexToolbar';
import { TimeSelector } from '@/liuyao/components/TimeSelector';
import { DivineInput } from '@/liuyao/components/DivineInput';
import { MeiHuaLayout } from '@/meihua/components/MeiHuaLayout';
import { GuaLiGuanLi } from '@/liuyao/components/GuaLiGuanLi';
import { MeihuaAIChat } from '@/meihua/components/MeihuaAIChat';
import { useHexagramStore } from '@/shared/store/hexagramStore';
import { preloadCnchar } from '@/meihua/core';

// 邵雍观梅占示例：辰年(5)十二月十七日申时(9)
const EXAMPLE_PARAMS = {
  yearBranchNum: 5,
  monthNum: 12,
  dayNum: 17,
  hourBranchNum: 9,
};

export function MeiHuaPage() {
  const meiHuaResult = useHexagramStore((s) => s.meiHuaResult);
  const divineMeiHua = useHexagramStore((s) => s.divineMeiHua);
  const leftColRef = useRef<HTMLDivElement>(null);
  const initRef = useRef(false);

  useEffect(() => {
    preloadCnchar();
  }, []);

  // 默认显示示例卦（邵雍观梅占）
  useEffect(() => {
    if (!initRef.current) {
      initRef.current = true;
      if (!meiHuaResult) {
        divineMeiHua('year-month-time', EXAMPLE_PARAMS);
      }
    }
  }, [meiHuaResult, divineMeiHua]);

  useEffect(() => {
    if (meiHuaResult && leftColRef.current) {
      leftColRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [meiHuaResult]);

  return (
    <HexToolbar title="梅花易数" pageType="meihua">
      {({ showRecords, locked, closeRecords }) =>
        showRecords ? (
          <GuaLiGuanLi pageType="meihua" onLoad={closeRecords} />
        ) : (
          <div className="h-full flex flex-col lg:flex-row gap-3 min-h-0">
            <div ref={leftColRef} className="w-full lg:w-1/2 flex flex-col gap-3 min-w-0 overflow-y-auto pr-1">
              <div className="space-y-2">
                <TimeSelector mode="meihua" locked={locked} />
                <DivineInput mode="meihua" locked={locked} />
              </div>
              <section>
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-1 h-4 bg-zw-gold rounded-full" />
                  <span className="text-xs font-bold text-zw-gold">卦象</span>
                  <div className="flex-1 border-t border-zw-border/50" />
                </div>
                <MeiHuaLayout />
              </section>
            </div>
            <div className="w-full lg:w-1/2 h-full min-h-0">
              <MeihuaAIChat />
            </div>
          </div>
        )
      }
    </HexToolbar>
  );
}
