import { useState, useRef, useEffect, useMemo } from 'react';
import { clsx } from 'clsx';
import { MeiHuaDiagramView } from './MeiHuaDiagramView';
import { useHexagramStore } from '@/shared/store/hexagramStore';
import { hexagramCore } from '@/shared/hexagram';
import { yaoListToTrigram } from '@/meihua/core/foundation/utils';
import { WAN_WU_LEI_XIANG } from '@/meihua/core/foundation/constants';
import { IS_NATIVE_PHONE } from '@/shared/utils/viewport';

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

  // PC/网页端：卦象随容器宽度等比放大（与六爻一致）；手机端不缩放
  const wrapRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    if (IS_NATIVE_PHONE) return;
    const wrap = wrapRef.current;
    const content = contentRef.current;
    if (!wrap || !content) return;
    // 基准宽度：在 zoom=1 下测量一次，避免 ResizeObserver 回调里读到已缩放后的
    // offsetWidth 导致 zoom 在 {f, 1} 之间来回振荡（卡片不停跳动）。
    // 注意：mainDiagram 是常量表缓存对象，重新起卦/加载同卦卦例时引用可能不变，
    // 因此依赖必须包含 symbols/changedDiagram/meiHuaResult 等真正变化的内容信号，
    // 否则新卦卡片宽度变化时基准过期，zoom 偏大导致卦象溢出（显示不全）。
    let baseWidth = 0;
    const measureBase = () => {
      const prevZoom = content.style.zoom;
      content.style.zoom = '1';
      baseWidth = content.offsetWidth;
      content.style.zoom = prevZoom;
    };
    measureBase();
    const compute = () => {
      if (!baseWidth) return;
      // 窄屏（笔记本/小窗口）允许缩小到 0.55 保证完整显示，宽屏放大上限 1.8
      const f = Math.min(Math.max(wrap.clientWidth / baseWidth, 0.55), 1.8);
      const next = Number(f.toFixed(3));
      setZoom((prev) => (Math.abs(prev - next) < 1e-6 ? prev : next));
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [mainDiagram, changedDiagram, meiHuaResult, symbols]);

  // 互卦/变卦经卦类象（useMemo 缓存，避免每次渲染重复计算）
  // 置于早退判断之前以遵守 Hooks 规则；输出与重构前一致
  const {
    mutualDiagram,
    huUpperXiang,
    huLowerXiang,
    huUpperLabel,
    huLowerLabel,
    bianUpperXiang,
    bianLowerXiang,
  } = useMemo(() => {
    const mutualDiagram = hexagramCore.getDiagram(mutualSymbols);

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
    return {
      mutualDiagram,
      huUpperXiang,
      huLowerXiang,
      huUpperLabel,
      huLowerLabel,
      bianUpperXiang,
      bianLowerXiang,
    };
  }, [meiHuaResult, mutualSymbols]);

  // hasNewResult 保持内联派生，保留 TS 对 meiHuaResult/meiHuaInterpretation 的类型窄化
  const hasNewResult = meiHuaResult && meiHuaInterpretation;

  if (!mainDiagram || symbols.length !== 6) {
    return null;
  }

  return (
    <div className="space-y-2">
      {/* 卦象展示：PC/网页端随容器等比放大
          注意：不用 justify-center + overflow-x-auto，子项溢出时 justify-center 会把
          左侧内容裁出滚动区域且无法滚动访问（显示不全）；改用子项 m-auto 居中，
          正常时视觉效果相同，溢出时左侧内容从 0 开始可滚动。 */}
      <div ref={wrapRef} className="w-full flex overflow-x-auto pb-1">
        <div ref={contentRef} className="flex gap-1.5 flex-nowrap shrink-0 m-auto" style={{ zoom }}>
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