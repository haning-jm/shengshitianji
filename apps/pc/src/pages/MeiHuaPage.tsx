import { useEffect, useRef, type ReactNode } from 'react';
import { HexToolbar } from '@/components/hexagram/HexToolbar';
import { TimeSelector } from '@/components/hexagram/TimeSelector';
import { DivineInput } from '@/components/hexagram/DivineInput';
import { MeiHuaLayout } from '@/components/hexagram/MeiHuaLayout';
import { GuaLiGuanLi } from '@/components/hexagram/GuaLiGuanLi';
import { MeihuaAIChat } from '@/shared/components/MeihuaAIChat';
import { useHexagramStore } from '@/store/hexagramStore';
import { getStrokeCount } from '@/core/meihua/foundation/hanzi-strokes';

// 预加载 cnchar（静态导入已加载，此处触发初始化）
function preloadCnchar() {
  try { getStrokeCount('一'); } catch { /* ignore */ }
}

const EXAMPLE_PARAMS = {
  yearBranchNum: 5,   // 辰年（邵雍观梅占）
  monthNum: 12,        // 十二月
  dayNum: 17,          // 十七日
  hourBranchNum: 9,    // 申时
};

function SectionHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex items-center gap-2 mb-2">
      <div className="w-1 h-4 bg-zw-gold rounded-full" />
      <span className="text-xs font-bold text-zw-gold">{title}</span>
      <div className="flex-1 border-t border-zw-border/50" />
      {action}
    </div>
  );
}

export function MeiHuaPage() {
  const meiHuaResult = useHexagramStore((s) => s.meiHuaResult);
  const divineMeiHua = useHexagramStore((s) => s.divineMeiHua);
  const leftColRef = useRef<HTMLDivElement>(null);
  const initRef = useRef(false);

  // 预加载 cnchar 汉字笔画库
  useEffect(() => {
    preloadCnchar();
  }, []);

  // 默认示例卦：邵雍观梅占（首次挂载且无结果时自动加载）
  useEffect(() => {
    if (!initRef.current) {
      initRef.current = true;
      if (!meiHuaResult) {
        divineMeiHua('year-month-time', EXAMPLE_PARAMS);
      }
    }
  }, [meiHuaResult, divineMeiHua]);

  // 起卦后滚动到顶部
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
              {/* 起卦区 */}
              <section>
                <SectionHeader title="起卦" />
                <div className="space-y-2">
                  <TimeSelector mode="meihua" locked={locked} />
                  <DivineInput mode="meihua" locked={locked} />
                </div>
              </section>

              {/* 卦象区 */}
              <section>
                <SectionHeader title="卦象" />
                <MeiHuaLayout />
              </section>
            </div>
            <div className="w-full lg:w-1/2 min-w-0">
              <MeihuaAIChat />
            </div>
          </div>
        )
      }
    </HexToolbar>
  );
}
