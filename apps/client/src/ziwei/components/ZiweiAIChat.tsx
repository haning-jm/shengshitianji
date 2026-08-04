import { useCallback } from 'react';
import type { ZiweiChart } from '@/ziwei/core/types';
import { generateZiweiInterpretation, type InterpretLayer } from '@/ziwei/core/ziwei-interpretation';
import { verifyZiweiInterpretation } from '@/ziwei/core/ziwei-verify';
import { useChartStore } from '@/ziwei/store/chartStore';
import { AIChat, type InterpretPayload } from '@/shared/components/AIChat';
import { parseQuestionIntent, formatLunarDate, type QuestionIntent } from '@/ziwei/core/question-intent';
import { generateHoroscopeChart } from '@/ziwei/core/horoscope';
import {
  getSiHuaByStem, getDaXianSiHua,
  getLiuNianSiHua, getLiuYueSiHua, getLiuRiSiHua, getLiuShiSiHua,
} from '@/ziwei/core/sihua';
import { STEMS, BRANCHES } from '@/ziwei/core/constants';

interface ZiweiAIChatProps {
  chart?: ZiweiChart | null;
  onQuotaChanged?: () => void;
}

/**
 * 按问题意图识别结果，为每个运限层独立排盘 + 计算四化，组装多层结构化数据。
 * 排盘是确定性算法（代码完成），AI 仅负责解读——职责分离，避免大模型算错四化/串宫。
 */
function buildLayers(nativeChart: ZiweiChart, intent: QuestionIntent): InterpretLayer[] {
  const { layers, params } = intent;
  const result: InterpretLayer[] = [];

  for (const view of layers) {
    // 本命原局：直接用本命盘 + 年干四化
    if (view === 'mingpan') {
      // ★年干须与盘面一致（立春换年）：直接用本命盘 lunarInfo 的年干支，
      // 勿用 getYearStemIndex(birthYear) 公历公式——立春前出生者（如2023-01-20）
      // 盘面年干是壬寅（立春换年），公历公式会算成癸卯，导致 AI 四化表与盘面徽章打架。
      const stemIndex = nativeChart.lunarInfo.yearStem;
      const branchIndex = nativeChart.lunarInfo.yearBranch;
      result.push({
        view: 'mingpan',
        label: '本命原局',
        chart: nativeChart,
        siHua: {
          stemName: STEMS[stemIndex] ?? '',
          stemBranch: `${STEMS[stemIndex] ?? ''}${BRANCHES[branchIndex] ?? ''}`,
          transforms: getSiHuaByStem(stemIndex),
        },
      });
      continue;
    }

    // 运限层：用 generateHoroscopeChart 旋转十二宫 + 对应层级四化
    const layerChart = generateHoroscopeChart(nativeChart, view, params);
    let siHua: InterpretLayer['siHua'] = null;
    let label = '';
    // 问题中提到农历日期（如"六月初一"）时，流月/流日/流时层名追加农历标注，
    // 让 AI 输出带农历、用户一眼能对上"我问的农历X月X日"对应哪个公历盘
    const lunarSuffix = intent.lunar ? `·${formatLunarDate(intent.lunar)}` : '';

    if (view === 'daxian') {
      const dx = nativeChart.daXians[params.daXianIndex];
      const sh = getDaXianSiHua(nativeChart, params.daXianIndex);
      // label 带大限宫干支，让 AI 原文照抄不再自行推算（避免 A 类四化天干错配）
      label = dx
        ? `大限盘（${dx.startAge}-${dx.endAge}岁 ${dx.palaceName}·${sh?.stemBranch ?? ''}宫干）`
        : '大限盘';
      siHua = sh ? { stemName: sh.stemName, stemBranch: sh.stemBranch, transforms: sh.transforms } : null;
    } else if (view === 'liunian') {
      // 传入月日让 getLiuNianSiHua 用 lunar-javascript 判定立春前后年柱
      // （如"2027年1月"立春前仍属丙午年→丙干四化，而非丁干）
      const sh = getLiuNianSiHua(params.liunianYear, params.liuyueMonth, params.liuriDay);
      label = `流年盘（${params.liunianYear}年·${sh.stemBranch}年）`;
      siHua = { stemName: sh.stemName, stemBranch: sh.stemBranch, transforms: sh.transforms };
    } else if (view === 'liuyue') {
      // 流月四化需日作为节气月判定锚点，未指定日时取月中(15)近似
      const sh = getLiuYueSiHua(params.liunianYear, params.liuyueMonth, params.liuriDay || 15);
      // label 带月柱干支（如"丙午月"），让 AI 原文照抄不再自行推算月干（避免把6月丙午月错算成乙巳月）
      label = `流月盘（${params.liunianYear}年${params.liuyueMonth}月·${sh.stemBranch}月${lunarSuffix}）`;
      siHua = { stemName: sh.stemName, stemBranch: sh.stemBranch, transforms: sh.transforms };
    } else if (view === 'liuri') {
      const sh = getLiuRiSiHua(params.liunianYear, params.liuyueMonth, params.liuriDay);
      // label 带日柱干支，让 AI 原文照抄不再自行推算日干
      label = `流日盘（${params.liunianYear}年${params.liuyueMonth}月${params.liuriDay}日·${sh.stemBranch}日${lunarSuffix}）`;
      siHua = { stemName: sh.stemName, stemBranch: sh.stemBranch, transforms: sh.transforms };
    } else if (view === 'liushi') {
      const sh = getLiuShiSiHua(params.liunianYear, params.liuyueMonth, params.liuriDay, params.liushiBranch);
      const branchName = BRANCHES[params.liushiBranch] ?? '';
      // label 带时柱干支，让 AI 原文照抄不再自行推算时干
      label = `流时盘（${params.liunianYear}年${params.liuyueMonth}月${params.liuriDay}日 ${branchName}时·${sh.stemBranch}时${lunarSuffix}）`;
      siHua = { stemName: sh.stemName, stemBranch: sh.stemBranch, transforms: sh.transforms };
    }

    result.push({ view, label, chart: layerChart, siHua });
  }

  return result;
}

export function ZiweiAIChat({ onQuotaChanged }: ZiweiAIChatProps) {
  // 本命盘与时间状态均取自 store（chart prop 为 displayChart，不用于解读数据）。
  // 解读改为"问题驱动"：按问题粒度动态生成多层运限盘，与当前停留的运限视图解耦。
  const nativeChart = useChartStore((s) => s.chart);
  const timeView = useChartStore((s) => s.timeView);
  const daXianIndex = useChartStore((s) => s.daXianIndex);
  const liunianYear = useChartStore((s) => s.liunianYear);
  const liuyueMonth = useChartStore((s) => s.liuyueMonth);
  const liuriDay = useChartStore((s) => s.liuriDay);
  const liushiBranch = useChartStore((s) => s.liushiBranch);
  // 排盘 UI 状态 setter：问题带明确时间词时同步跳转盘面到对应运限层，方便核对宫格
  const setTimeView = useChartStore((s) => s.setTimeView);
  const setDaXianIndex = useChartStore((s) => s.setDaXianIndex);
  const setLiunianYear = useChartStore((s) => s.setLiunianYear);
  const setLiuyueMonth = useChartStore((s) => s.setLiuyueMonth);
  const setLiuriDay = useChartStore((s) => s.setLiuriDay);
  const setLiushiBranch = useChartStore((s) => s.setLiushiBranch);

  const buildPayload = useCallback(
    (question: string): InterpretPayload | null => {
      if (!nativeChart) return null;

      // 意图识别：解析问题中的年份/月/日/时辰 + 主题，按粒度决定叠加层数
      const intent = parseQuestionIntent(question, {
        nativeChart,
        state: { daXianIndex, liunianYear, liuyueMonth, liuriDay, liushiBranch, timeView },
      });

      // 问题带明确时间词（问某年/某月/某日/某时）时，同步把排盘 UI 跳到最细粒度对应层与参数，
      // 用户提问后盘面自动显示所问时间（如"后年六月初五"→自动切到流日盘），无需手动选。
      // 无时间词（如"命盘如何"）保持当前停留视图，不打扰正在看的盘。
      if (intent.granularity !== 'none' && intent.questionView !== 'mingpan') {
        setTimeView(intent.questionView);
        setDaXianIndex(intent.params.daXianIndex);
        setLiunianYear(intent.params.liunianYear);
        setLiuyueMonth(intent.params.liuyueMonth);
        setLiuriDay(intent.params.liuriDay);
        setLiushiBranch(intent.params.liushiBranch);
      }

      // 多层排盘 + 四化计算（代码排盘，AI 只解读）
      const layers = buildLayers(nativeChart, intent);

      // 组装多层结构化文本（完整十二宫数据，AI 自行根据问题聚焦宫位）
      const text = generateZiweiInterpretation(nativeChart, question, layers);

      return {
        payload: {
          text,
          // view 保留为当前停留视图（兼容旧服务端逻辑）
          view: timeView,
          // questionView 为问题最细粒度层级，服务端据此注入对应运限规则与输出模板
          questionView: intent.questionView,
          // 层级列表（有序），服务端据此注入分步推理链
          layers: intent.layers,
          // 叠加层数
          layerCount: intent.layers.length,
          hasYunxianStack: intent.layers.length > 1,
        },
        question,
      };
    },
    [nativeChart, timeView, daXianIndex, liunianYear, liuyueMonth, liuriDay, liushiBranch, setTimeView, setDaXianIndex, setLiunianYear, setLiuyueMonth, setLiuriDay, setLiushiBranch],
  );

  // 解读完成后的数据一致性校验：AI 引用的宫干支/四化必须出自客户端排盘数据，
  // 否则判定为模型编造并明确提示用户不可采信（排盘数据由确定性算法算出，必然正确）
  const verifyResult = useCallback((fullText: string, payload: Record<string, unknown>): string | null => {
    const payloadText = typeof payload.text === 'string' ? payload.text : '';
    const violations = verifyZiweiInterpretation(fullText, payloadText);
    if (!violations.length) return null;
    const shown = violations.slice(0, 8).join('、');
    const more = violations.length > 8 ? ` 等${violations.length}处` : '';
    return `AI 解读中出现 ${violations.length} 处与命盘数据不符的表述（${shown}${more}）。这些内容不在您的命盘数据中，系模型编造，请勿采信；可更换更强大的模型后重新解读。`;
  }, []);

  const placeholder = (
    <div className="space-y-3 py-2">
      {/* 流派介绍 */}
      <div>
        <div className="flex items-center gap-1.5 mb-1.5">
          <div className="w-1 h-3.5 bg-zw-gold rounded-full" />
          <span className="text-xs font-bold text-zw-gold">紫微斗数 · 倪海厦体系（三合派）</span>
        </div>
        <div className="space-y-1 text-[0.6875rem] text-zw-text-secondary leading-relaxed">
          <p>以陈希夷一脉紫微斗数为根本，依据出生时间排定命盘；</p>
          <p>十二宫位定人生格局，星曜庙旺落陷辨吉凶；</p>
          <p>三方四正会照为核心，大限流年推运，四化飞星引动。</p>
        </div>
      </div>

      {/* 排盘方式 */}
      <div>
        <p className="text-[0.8125rem] font-bold text-zw-gold mb-1.5">排盘方式</p>
        <div className="space-y-1 text-[0.6875rem] text-zw-text-secondary leading-relaxed">
          <p>输入出生年月日时，自动排定命盘：</p>
          <p><span className="text-zw-text-primary font-medium">十二宫位：</span>命宫、兄弟、夫妻、子女、财帛、疾厄、迁移、奴仆、官禄、田宅、福德、父母</p>
          <p><span className="text-zw-text-primary font-medium">十四主星：</span>紫微、天机、太阳、武曲、天同、廉贞、天府、太阴、贪狼、巨门、天相、天梁、七杀、破军</p>
        </div>
      </div>

      {/* 断卦体系 */}
      <div>
        <p className="text-[0.8125rem] font-bold text-zw-gold mb-1.5">断卦体系</p>
        <div className="space-y-0.5 text-[0.6875rem] text-zw-text-secondary leading-relaxed">
          <p><span className="text-zw-text-primary font-medium">星曜庙旺：</span>主星入庙为旺，落陷为衰</p>
          <p><span className="text-zw-text-primary font-medium">三方四正：</span>本宫、对宫、三合宫会照定格局</p>
          <p><span className="text-zw-text-primary font-medium">大限流年：</span>十年大运与流年走势</p>
          <p><span className="text-zw-text-primary font-medium">四化飞星：</span>化禄、化权、化科、化忌引动</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-full min-h-0">
      <AIChat
        dataReady={!!nativeChart}
        emptyTitle="紫微待排盘"
        emptyDescription="输入生辰后  将依据命盘结构铁口直断。"
        buildPayload={buildPayload}
        interpretType="ziwei"
        onQuotaChanged={onQuotaChanged}
        refreshKey={nativeChart}
        placeholder={placeholder}
        verifyResult={verifyResult}
      />
    </div>
  );
}
