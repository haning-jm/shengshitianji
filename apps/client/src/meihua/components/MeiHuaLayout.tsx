import { useState } from 'react';
import { clsx } from 'clsx';
import { MeiHuaDiagramView } from './MeiHuaDiagramView';
import { useHexagramStore } from '@/shared/store/hexagramStore';
import { hexagramCore } from '@/shared/hexagram';
import { yaoListToTrigram } from '@/meihua/core/foundation/utils';
import { WAN_WU_LEI_XIANG } from '@/meihua/core/foundation/constants';

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1 mb-1">
      <div className="w-1 h-3 bg-zw-gold rounded-full" />
      <span className=" text-[0.6875rem] font-semibold text-zw-gold">{children}</span>
    </div>
  );
}

function JudgmentBadge({ judgment }: { judgment: string }) {
  return (
    <span className={clsx(
      ' text-[0.6875rem] font-semibold px-1.5 py-0.5 rounded border',
      judgment === '大吉' ? 'text-zw-success border-zw-success/30 bg-zw-success/5' :
        judgment === '大凶' ? 'text-zw-danger border-zw-danger/30 bg-zw-danger/5' :
          judgment === '中吉' ? 'text-zw-success/80 border-zw-success/20 bg-zw-success/5' :
            'text-zw-warning border-zw-warning/30 bg-zw-warning/5'
    )}>
      {judgment}
    </span>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-1 text-[0.6875rem] ">
      <span className="text-zw-text-tertiary shrink-0 w-14">{label}</span>
      <span className="text-zw-text-primary">{children}</span>
    </div>
  );
}

export function MeiHuaLayout() {
  const {
    symbols,
    mainDiagram,
    changedDiagram,
    mutualSymbols,
    gutiSchoolResult,
    meiHuaResult,
    meiHuaInterpretation,
  } = useHexagramStore();

  const [showLeiXiang, setShowLeiXiang] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  if (!mainDiagram || symbols.length !== 6) {
    return null;
  }

  const mutualDiagram = hexagramCore.getDiagram(mutualSymbols);
  const hasNewResult = meiHuaResult && meiHuaInterpretation;

  // 互卦/变卦经卦类象
  let huUpperXiang: string[] = [];
  let huLowerXiang: string[] = [];
  let huUpperLabel = '';
  let huLowerLabel = '';
  let bianUpperXiang: string[] = [];
  let bianLowerXiang: string[] = [];
  if (meiHuaResult) {
    const { huYaoList, bianYaoList, movingLine } = meiHuaResult;
    if (huYaoList.length >= 6) {
      const huUpper = yaoListToTrigram(huYaoList.slice(3, 6));
      const huLower = yaoListToTrigram(huYaoList.slice(0, 3));
      const tiIsUpper = movingLine >= 1 && movingLine <= 3;
      const huUpperData = WAN_WU_LEI_XIANG[huUpper.name];
      const huLowerData = WAN_WU_LEI_XIANG[huLower.name];
      huUpperLabel = tiIsUpper ? '体互' : '用互';
      huLowerLabel = tiIsUpper ? '用互' : '体互';
      huUpperXiang = huUpperData ? huUpperData.map(c => `${c.category}：${c.items.join('、')}`) : [];
      huLowerXiang = huLowerData ? huLowerData.map(c => `${c.category}：${c.items.join('、')}`) : [];
    }
    if (bianYaoList.length >= 6) {
      const bianUpper = yaoListToTrigram(bianYaoList.slice(3, 6));
      const bianLower = yaoListToTrigram(bianYaoList.slice(0, 3));
      const bianUpperData = WAN_WU_LEI_XIANG[bianUpper.name];
      const bianLowerData = WAN_WU_LEI_XIANG[bianLower.name];
      bianUpperXiang = bianUpperData ? bianUpperData.map(c => `${c.category}：${c.items.join('、')}`) : [];
      bianLowerXiang = bianLowerData ? bianLowerData.map(c => `${c.category}：${c.items.join('、')}`) : [];
    }
  }

  return (
    <div className="space-y-2">
      {/* 卦象展示 */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 flex-nowrap">
        <MeiHuaDiagramView
          title={`本卦 · ${meiHuaResult?.hexagramNames.benGua || hexagramCore.getMeiHuaDiagramName(mainDiagram)}`}
          symbols={symbols}
          diagram={mainDiagram}
          tiYong={gutiSchoolResult?.tiYong}
          highlight
        />

        {mutualDiagram && (
          <MeiHuaDiagramView
            title={`互卦 · ${meiHuaResult?.hexagramNames.huGua || hexagramCore.getMeiHuaDiagramName(mutualDiagram)}`}
            symbols={mutualSymbols}
            diagram={mutualDiagram}
            tiYong={meiHuaInterpretation?.huGuaAnalysis ? { relation: meiHuaInterpretation.huGuaAnalysis.processJudgment } : undefined}
          />
        )}

        {changedDiagram && (
          <MeiHuaDiagramView
            title={`变卦 · ${meiHuaResult?.hexagramNames.bianGua || hexagramCore.getMeiHuaDiagramName(changedDiagram)}`}
            symbols={hexagramCore.changeDiagram(symbols)}
            diagram={changedDiagram}
            tiYong={meiHuaInterpretation?.bianGuaAnalysis ? { relation: meiHuaInterpretation.bianGuaAnalysis.outcomeJudgment } : undefined}
          />
        )}
      </div>

      {/* 断卦结论 */}
      {hasNewResult && (
        <div className="space-y-2">
          {/* 综合断语：始终置顶显示 */}
          <div className="bg-zw-bg-secondary rounded border border-zw-gold/30 p-2">
            <SectionTitle>综合断语</SectionTitle>
            <div className=" text-[0.6875rem] text-zw-text-primary whitespace-pre-line leading-relaxed">
              {meiHuaInterpretation.comprehensiveJudgment}
            </div>
          </div>

          {/* 详细分析：默认折叠 */}
          <div className="bg-zw-bg-secondary rounded border border-zw-border overflow-hidden">
            <button
              onClick={() => setShowDetails(!showDetails)}
              className="w-full flex items-center justify-between px-2 py-1.5 text-[0.6875rem] text-zw-text-secondary hover:bg-zw-bg-primary/50 transition-colors"
            >
              <span className="flex items-center gap-1">
                <span className={clsx('transition-transform', showDetails && 'rotate-90')}>▶</span>
                详细分析
              </span>
              <span className="text-zw-text-tertiary">体用/旺衰/互变/典籍</span>
            </button>
            {showDetails && (
              <div className="px-2 pb-2 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  {/* 体用生克 */}
                  <div className="bg-zw-bg-primary rounded border border-zw-border p-2">
                    <SectionTitle>体用生克</SectionTitle>
                    <div className="space-y-0.5">
                      <Row label="体卦">
                        {meiHuaResult.tiGua.name}（{meiHuaResult.tiGua.wuxing}）
                      </Row>
                      <Row label="用卦">
                        {meiHuaResult.yongGua.name}（{meiHuaResult.yongGua.wuxing}）
                      </Row>
                      <Row label="关系">
                        <span className="font-semibold">{meiHuaInterpretation.tiYongRelation.relation}</span>
                        <JudgmentBadge judgment={meiHuaInterpretation.tiYongRelation.judgment} />
                      </Row>
                    </div>
                  </div>

                  {/* 月令旺衰 */}
                  <div className="bg-zw-bg-primary rounded border border-zw-border p-2">
                    <SectionTitle>月令旺衰</SectionTitle>
                    <div className="space-y-0.5">
                      <Row label="体卦">{meiHuaInterpretation.wangShuaiAdjustment.tiStatus}</Row>
                      <Row label="用卦">{meiHuaInterpretation.wangShuaiAdjustment.yongStatus}</Row>
                      <Row label="修正">{meiHuaInterpretation.wangShuaiAdjustment.adjustedJudgment}</Row>
                    </div>
                  </div>

                  {/* 互卦过程 */}
                  <div className="bg-zw-bg-primary rounded border border-zw-border p-2">
                    <SectionTitle>互卦过程</SectionTitle>
                    <div className="space-y-0.5">
                      <Row label="体互">{meiHuaInterpretation.huGuaAnalysis.tiHuRelation}</Row>
                      <Row label="用互">{meiHuaInterpretation.huGuaAnalysis.yongHuRelation}</Row>
                      <div className=" text-[0.6875rem] text-zw-text-primary leading-relaxed mt-0.5">
                        {meiHuaInterpretation.huGuaAnalysis.processJudgment}
                      </div>
                    </div>
                  </div>

                  {/* 变卦结局 */}
                  <div className="bg-zw-bg-primary rounded border border-zw-border p-2">
                    <SectionTitle>变卦结局</SectionTitle>
                    <div className="space-y-0.5">
                      <Row label="关系">{meiHuaInterpretation.bianGuaAnalysis.finalRelation}</Row>
                      <div className=" text-[0.6875rem] text-zw-text-primary leading-relaxed mt-0.5">
                        {meiHuaInterpretation.bianGuaAnalysis.outcomeJudgment}
                      </div>
                      <Row label="应期">{meiHuaInterpretation.bianGuaAnalysis.yingQi}</Row>
                    </div>
                  </div>
                </div>

                {/* 典籍原文 */}
                <div className="bg-zw-bg-primary rounded border border-zw-border p-2">
                  <SectionTitle>典籍原文</SectionTitle>
                  <div className="space-y-1.5">
                    <div className=" text-[0.6875rem] text-zw-text-primary leading-relaxed">
                      {meiHuaInterpretation.leiXiangReading.guaNameReading}
                    </div>
                    <div className=" text-[0.6875rem] text-zw-text-secondary">
                      {meiHuaInterpretation.leiXiangReading.yaoCiReading}
                    </div>
                    <div className=" text-[0.6875rem] text-zw-gold font-medium">合卦意象：</div>
                    <div className=" text-[0.6875rem] text-zw-text-secondary">
                      {meiHuaInterpretation.leiXiangReading.hexagramXiang}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 万物类象 — 默认折叠 */}
          <div className="bg-zw-bg-secondary rounded border border-zw-border overflow-hidden">
            <button
              onClick={() => setShowLeiXiang(!showLeiXiang)}
              className="w-full flex items-center justify-between px-2 py-1.5 text-[0.6875rem] text-zw-text-secondary hover:bg-zw-bg-primary/50 transition-colors"
            >
              <span className="flex items-center gap-1">
                <span className={clsx('transition-transform', showLeiXiang && 'rotate-90')}>▶</span>
                万物类象
              </span>
              <span className="text-zw-text-tertiary">六经卦</span>
            </button>
            {showLeiXiang && (
              <div className="px-2 pb-2 space-y-2">
                {/* 体卦 */}
                <div>
                  <div className=" text-[0.6875rem] text-zw-gold font-medium mb-0.5">
                    体卦【{meiHuaResult.tiGua.name}】
                  </div>
                  {meiHuaInterpretation.leiXiangReading.tiGuaXiang.map((x, i) => (
                    <div key={`ti-${i}`} className=" text-[0.6875rem] text-zw-text-tertiary">{x}</div>
                  ))}
                </div>
                {/* 用卦 */}
                <div>
                  <div className=" text-[0.6875rem] text-zw-gold font-medium mb-0.5">
                    用卦【{meiHuaResult.yongGua.name}】
                  </div>
                  {meiHuaInterpretation.leiXiangReading.yongGuaXiang.map((x, i) => (
                    <div key={`yong-${i}`} className=" text-[0.6875rem] text-zw-text-tertiary">{x}</div>
                  ))}
                </div>
                {/* 互卦上卦 */}
                {huUpperXiang.length > 0 && (
                  <div>
                    <div className=" text-[0.6875rem] text-zw-gold font-medium mb-0.5">
                      互卦上卦{huUpperLabel ? `（${huUpperLabel}）` : ''}
                    </div>
                    {huUpperXiang.map((x, i) => (
                      <div key={`hu-up-${i}`} className=" text-[0.6875rem] text-zw-text-tertiary">{x}</div>
                    ))}
                  </div>
                )}
                {/* 互卦下卦 */}
                {huLowerXiang.length > 0 && (
                  <div>
                    <div className=" text-[0.6875rem] text-zw-gold font-medium mb-0.5">
                      互卦下卦{huLowerLabel ? `（${huLowerLabel}）` : ''}
                    </div>
                    {huLowerXiang.map((x, i) => (
                      <div key={`hu-lo-${i}`} className=" text-[0.6875rem] text-zw-text-tertiary">{x}</div>
                    ))}
                  </div>
                )}
                {/* 变卦上卦 */}
                {bianUpperXiang.length > 0 && (
                  <div>
                    <div className=" text-[0.6875rem] text-zw-gold font-medium mb-0.5">
                      变卦上卦
                    </div>
                    {bianUpperXiang.map((x, i) => (
                      <div key={`bian-up-${i}`} className=" text-[0.6875rem] text-zw-text-tertiary">{x}</div>
                    ))}
                  </div>
                )}
                {/* 变卦下卦 */}
                {bianLowerXiang.length > 0 && (
                  <div>
                    <div className=" text-[0.6875rem] text-zw-gold font-medium mb-0.5">
                      变卦下卦
                    </div>
                    {bianLowerXiang.map((x, i) => (
                      <div key={`bian-lo-${i}`} className=" text-[0.6875rem] text-zw-text-tertiary">{x}</div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}