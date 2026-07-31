import { useState, useRef, useEffect, memo } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useChartStore } from '@/store/chartStore';
import { useAIStore } from '@/store/aiStore';
import { useAIStream } from '@/core/use-ai-stream';
import type { ZiweiChart, Palace } from '@/core/ziwei/types';
import { generateHoroscopeChart } from '@/core/ziwei/algorithm';
import { useSampleStore } from '@/store/sampleStore';
import { validateInterpretation } from '@/core/ziwei/interpretation-validator';
import {
  VIEW_LABELS,
  buildPayload,
  detectTopicFromQuestion,
  type Message,
  type SelectedSiHua,
} from './insight-helpers';

interface InsightPanelProps {
  chart?: ZiweiChart;
  selectedPalace?: Palace | null;
  selectedSiHua?: SelectedSiHua | null;
}

// 问题3修复：使用 memo 避免流式更新时不必要的重新渲染
const AiContent = memo(function AiContent({ text, streaming }: { text: string; streaming?: boolean }) {
  // 问题3修复：使用基于内容的稳定 key，避免数组索引导致流式更新时重新挂载
  const lines = text.split('\n');
  return (
    <div className="space-y-0.5">
      {lines.map((line, i) => {
        // 用行号+内容前缀作为 key，流式追加时已有行保持稳定
        const stableKey = `${i}-${line.length > 0 ? line[0] : 'empty'}`;
        const sectionMatch = line.match(/^\*\*【(.+?)】\*\*$/);
        if (sectionMatch) {
          return (
            <div key={stableKey} className="pt-3 pb-0.5 first:pt-0">
              <span className="text-[13px] font-semibold tracking-wide text-zw-gold">
                【{sectionMatch[1]}】
              </span>
            </div>
          );
        }
        if (line.trim() === '') return <div key={stableKey} className="h-1" />;
        const parts = line.split(/\*\*(.+?)\*\*/);
        return (
          <div key={stableKey} className="text-[13px] leading-relaxed text-zw-text-secondary">
            {parts.map((part, j) => {
              if (j % 2 === 0) return part;
              const isSectionTitle = part.startsWith('【') && part.endsWith('】');
              return (
                <strong
                  key={j}
                  className={
                    isSectionTitle
                      ? 'font-semibold text-zw-gold'
                      : 'font-medium text-zw-text-primary'
                  }
                >
                  {part}
                </strong>
              );
            })}
          </div>
        );
      })}
      {streaming && (
        <span className="inline-block w-1.5 h-3 ml-0.5 animate-pulse rounded-sm align-middle bg-zw-gold/60" />
      )}
    </div>
  );
});

export function InsightPanel({ chart: chartProp, selectedPalace, selectedSiHua }: InsightPanelProps) {
  const { chart: storeChart } = useChartStore();
  const chart = chartProp ?? storeChart;
  const { getActiveModel } = useAIStore();
  const activeModel = getActiveModel();

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const messagesRef = useRef<Message[]>([]);
  const sendingRef = useRef(false); // P2-11修复：替代 loadingRef，用于防止重入
  const lastSiHuaKey = useRef<string | undefined>(undefined);
  const lastViewRef = useRef<string | undefined>(undefined);
  const scrollRef = useRef<HTMLDivElement>(null);
  // P2-11修复：保存当前请求的运限栈与命盘上下文，供 onDone 回调中 validateInterpretation 使用
  const streamContextRef = useRef<{ yunxianStack?: Array<{ chart: ZiweiChart; label: string }>; chart?: ZiweiChart }>({});

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // P2-11修复：改用 useAIStream hook 统一管理流式/缓存/超时/重试
  // P1-5修复：解构 cancel，组件卸载时调用避免流式请求/超时定时器残留
  const { loading, send: aiSend, cancel: aiCancel } = useAIStream({
    onDelta: (fullText) => {
      // 流式增量：更新最后一条 assistant 消息
      setMessages((prev) => {
        const updated = [...prev];
        const lastIdx = updated.length - 1;
        if (lastIdx >= 0 && updated[lastIdx].role === 'assistant') {
          updated[lastIdx] = { role: 'assistant', content: fullText };
        }
        return updated;
      });
    },
    onDone: (fullText) => {
      // 流式完成：执行数据自校验
      const ctx = streamContextRef.current;
      if (ctx.chart && fullText) {
        const issues = validateInterpretation(fullText, ctx.chart, ctx.yunxianStack);
        if (issues.length > 0) {
          setMessages((prev) => {
            const updated = [...prev];
            const lastIdx = updated.length - 1;
            if (lastIdx >= 0 && updated[lastIdx].role === 'assistant') {
              updated[lastIdx] = { ...updated[lastIdx], validation: issues };
            }
            return updated;
          });
        }
      }
    },
    onError: (errMsg) => {
      // 错误：替换空 assistant 消息或追加错误提示
      setMessages((prev) => {
        const updated = [...prev];
        const lastIdx = updated.length - 1;
        if (lastIdx >= 0 && updated[lastIdx].role === 'assistant' && updated[lastIdx].content === '') {
          updated[lastIdx] = { role: 'assistant', content: `解读失败：${errMsg}` };
        } else {
          updated.push({ role: 'assistant', content: `解读失败：${errMsg}` });
        }
        return updated;
      });
    },
    onRetry: (attempt, delay) => {
      // 速率限制重试：更新最后一条 assistant 消息显示等待提示
      setMessages((prev) => {
        const updated = [...prev];
        const lastIdx = updated.length - 1;
        if (lastIdx >= 0 && updated[lastIdx].role === 'assistant') {
          updated[lastIdx] = {
            ...updated[lastIdx],
            content: `触发速率限制，${delay / 1000}秒后重试(${attempt}/3)...`,
          };
        }
        return updated;
      });
    },
    timeout: 60000,
  });

  // P1-5修复：组件卸载时取消进行中的流式请求，释放超时定时器与后端流通道
  useEffect(() => () => aiCancel(), [aiCancel]);

  // 初始不自动加载，等待用户选择时间视图和主题
  useEffect(() => {
    lastViewRef.current = chart?.scopeInfo?.view ?? 'mingpan';
  }, []);

  // 时间层级或运限参数切换时保留对话历史（AI 收到的是五层运限栈综合数据，切换层级不影响已有解读）
  // 仅更新视图引用和重置四化去重 key，不清空 messages
  useEffect(() => {
    const currentView = chart?.scopeInfo?.view ?? 'mingpan';
    const currentScope = chart?.scopeInfo
      ? `${currentView}:${chart.scopeInfo.stemIndex}:${chart.scopeInfo.label}`
      : currentView;
    if (currentScope === lastViewRef.current) return;
    lastViewRef.current = currentScope;
    lastSiHuaKey.current = undefined; // 重置四化去重 key，允许相同四化标签二次点击
  }, [chart?.scopeInfo?.view, chart?.scopeInfo?.stemIndex, chart?.scopeInfo?.label]);

  // 命盘变化（切换不同人）时重置解读状态
  useEffect(() => {
    lastSiHuaKey.current = undefined;
    setMessages([]);
  }, [chart?.birthInfo]);

  useEffect(() => {
    if (!selectedSiHua) return;
    const key = `${selectedSiHua.starName}-${selectedSiHua.siHua}-${selectedSiHua.view}`;
    if (key === lastSiHuaKey.current) return;
    if (sendingRef.current) return; // 发送中时不设置 key，允许后续重试
    lastSiHuaKey.current = key;

    const palaceOfStar = chart?.palaces.find((p) => p.stars.some((s) => s.name === selectedSiHua.starName));
    const palaceName = palaceOfStar?.name ?? '未知宫位';
    const viewLabel = VIEW_LABELS[selectedSiHua.view] ?? selectedSiHua.view;

    const prompt = `请分析【${viewLabel}${selectedSiHua.starName}化${selectedSiHua.siHua}】的飞化影响，落宫【${palaceName}】。`;

    sendMessage(prompt, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSiHua]);

  if (!chart) {
    return (
      <div className="p-4 rounded-xl border border-zw-border bg-zw-bg-secondary text-sm text-zw-text-secondary">
        请先起盘，再使用命理解读。
      </div>
    );
  }

  if (!activeModel) {
    return (
      <div className="p-4 rounded-xl border border-zw-border bg-zw-bg-secondary text-sm text-zw-text-secondary">
        尚未配置模型，请前往设置页添加。
      </div>
    );
  }

  if (!activeModel.apiKey) {
    return (
      <div className="p-4 rounded-xl border border-zw-border bg-zw-bg-secondary text-sm text-zw-text-secondary">
        <p className="mb-3">当前模型未配置 API Key，无法进行解读。</p>
        <Link
          to="/settings"
          className="inline-block px-4 py-2 rounded-lg bg-zw-accent text-zw-accent-text text-xs hover:bg-zw-accent-hover transition-colors"
        >
          前往设置页配置
        </Link>
      </div>
    );
  }

  const streamResponse = async (
    question: string,
    ragTopic?: string,
    topicKey?: string,
  ) => {
    if (!activeModel) return;

    // RAG 注入：从样本库取同盘样本的当前主题解读作为 reference
    // 问答模式：根据用户问题文本动态识别主题宫位，覆盖 selectedPalace
    const resolvedTopic = topicKey;
    const sampleTopics = useSampleStore.getState().sampleTopics;
    const effectiveTopic = resolvedTopic || ragTopic;
    const topicContent = effectiveTopic ? sampleTopics?.[effectiveTopic] : undefined;
    // 从用户问题中识别主题宫位
    const detectedTopic = question
      ? detectTopicFromQuestion(question)
      : undefined;
    // 主题宫位优先级：用户问题识别 > 用户点击宫位
    const focusPalace = detectedTopic?.palace ?? selectedPalace?.name;
    const themeLabel = detectedTopic
      ? detectedTopic.topicLabel
      : (selectedPalace ? `${selectedPalace.name}专题` : undefined);
    // 运限盘下传入本命盘原局，供数据叠加本命星曜+三方四正+四化
    const baseChart = chart !== storeChart && storeChart ? storeChart : undefined;
    // 任何问题都生成五层运限栈（大限/流年/流月/流日/流时），让 AI 综合多层运限分析
    let yunxianStack: Array<{ chart: ZiweiChart; label: string }> | undefined;
    if (storeChart) {
      try {
        const now = new Date();
        const liunianYear = now.getFullYear();
        const liuyueMonth = now.getMonth() + 1;
        const liuriDay = now.getDate();
        const liushiBranch = Math.floor((now.getHours() + 1) / 2) % 12;
        const branchNames = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
        const dxIndex = storeChart.currentDaXianIndex;
        const commonParams = { daXianIndex: dxIndex, liunianYear, liuyueMonth, liuriDay, liushiBranch };
        yunxianStack = [];
        // 大限盘
        const daxianChart = generateHoroscopeChart(storeChart, 'daxian', commonParams);
        yunxianStack.push({ chart: daxianChart, label: `当前大限盘（${daxianChart.scopeInfo?.label ?? ''}）` });
        // 流年盘
        const liunianChart = generateHoroscopeChart(storeChart, 'liunian', commonParams);
        yunxianStack.push({ chart: liunianChart, label: `${liunianYear}年流年盘` });
        // 流月盘
        const liuyueChart = generateHoroscopeChart(storeChart, 'liuyue', commonParams);
        yunxianStack.push({ chart: liuyueChart, label: `${liunianYear}年${liuyueMonth}月流月盘` });
        // 流日盘
        const liuriChart = generateHoroscopeChart(storeChart, 'liuri', commonParams);
        yunxianStack.push({ chart: liuriChart, label: `${liunianYear}年${liuyueMonth}月${liuriDay}日流日盘` });
        // 流时盘
        const liushiChart = generateHoroscopeChart(storeChart, 'liushi', commonParams);
        yunxianStack.push({ chart: liushiChart, label: `${liuriDay}日${branchNames[liushiBranch]}时流时盘` });
      } catch (err) {
        console.error('生成运限栈失败，跳过多层运限注入:', err);
      }
    }
    // 纯数据 payload（提示词规则由服务端私有模块根据 view/focusPalace/theme 动态组装）
    const payloadMeta = buildPayload(chart, focusPalace, themeLabel, baseChart, yunxianStack);
    const payload: Record<string, unknown> = { ...payloadMeta };
    if (topicContent) {
      payload.reference = topicContent;
    }

    // AI 缓存 key：纳入运限参数，避免不同大限/流年命中相同缓存
    const birthInfoKey = JSON.stringify({
      y: chart.birthInfo.year,
      m: chart.birthInfo.month,
      d: chart.birthInfo.day,
      h: chart.birthInfo.hour,
      g: chart.birthInfo.gender,
    });
    const scopeKey = chart.scopeInfo
      ? `${chart.scopeInfo.view}:${chart.scopeInfo.stemIndex}:${chart.scopeInfo.label}`
      : 'mingpan';
    const cacheKey = `${birthInfoKey}::${scopeKey}::${question}`;

    // P2-11修复：保存运限栈与命盘上下文，供 onDone 回调中 validateInterpretation 使用
    streamContextRef.current = { yunxianStack, chart };

    // 推入空 assistant 消息：流式增量(onDelta)和缓存命中都会填充此消息
    setMessages((prev) => [...prev, { role: 'assistant', content: '' }]);

    // 调用 useAIStream 统一处理流式/缓存/超时/重试
    await aiSend(payload, question, activeModel, cacheKey);
  };

  const sendMessage = (text: string, hidden = false, ragTopic?: string, topicKey?: string) => {
    if (!text.trim() || sendingRef.current) return;
    sendingRef.current = true;

    const userMsg: Message = { role: 'user', content: text, hidden };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    // P2-11修复：流式逻辑统一交给 useAIStream，finally 中重置 sendingRef
    streamResponse(text, ragTopic, topicKey).finally(() => {
      sendingRef.current = false;
    });
  };

  const handleSend = () => {
    sendMessage(input);
  };

  return (
    <div className="h-full flex flex-col rounded-xl overflow-hidden border border-zw-border bg-zw-bg-secondary">
      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="text-5xl mb-4 text-zw-gold/30 animate-pulse">✦</div>
            <p className="text-xs mb-1.5 text-zw-text-secondary">
              命理问答
            </p>
            <p className="text-xs leading-relaxed text-zw-text-tertiary max-w-[16rem]">
              点击命盘宫位选择主题，或在下方输入问题（如"我有几个子女""今年适合换工作吗"），将基于原典断语为您解读。
            </p>
          </div>
        )}

        <AnimatePresence initial={false}>
          {messages.map((msg, i) => {
            if (msg.role === 'user' && msg.hidden) return null;

            // 问题3修复：使用稳定 key（role+index），避免流式更新时 content.length 变化导致 key 变化、组件重新挂载闪屏
            const msgKey = `${msg.role}-${i}`;

            if (msg.role === 'user') {
              return (
                <motion.div
                  key={msgKey}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex justify-end"
                >
                  <div className="max-w-[85%] rounded-xl px-3 py-2 text-[11px] bg-zw-gold/10 border border-zw-gold/20 text-zw-gold">
                    {msg.content}
                  </div>
                </motion.div>
              );
            }

            const isLastMsg = i === messages.length - 1;
            return (
              <motion.div key={msgKey} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                <div className="text-[9px] tracking-widest mb-2 flex items-center gap-1.5 text-zw-text-tertiary">
                  <span className="text-zw-gold/40">✦</span>
                  命理解读
                </div>
                <AiContent text={msg.content} streaming={loading && isLastMsg} />
                {msg.validation && msg.validation.length > 0 && (
                  <div className={`mt-3 p-2.5 rounded-lg border text-[10px] leading-relaxed ${
                    msg.validation.some(v => v.severity === 'error')
                      ? 'bg-zw-danger/5 border-zw-danger/25'
                      : 'bg-zw-warning/5 border-zw-warning/25'
                  }`}>
                    <div className={`font-semibold mb-1.5 ${
                      msg.validation.some(v => v.severity === 'error') ? 'text-zw-danger' : 'text-zw-warning'
                    }`}>
                      {msg.validation.some(v => v.severity === 'error') ? '✗ 数据校验发现问题' : '⚠ 数据校验提醒'}
                    </div>
                    {msg.validation.map((v, vi) => (
                      <div key={vi} className="mb-1 last:mb-0">
                        <span className={v.severity === 'error' ? 'text-zw-danger' : 'text-zw-warning'}>
                          {v.severity === 'error' ? '✗' : '⚠'} {v.message}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Input */}
      <div className="flex-shrink-0 px-3 pb-3 pt-2 border-t border-zw-border">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
            placeholder="输入您的问题，如：我有几个子女？今年适合换工作吗？"
            disabled={loading}
            className="flex-1 rounded-lg px-3 py-2 text-[11px] focus:outline-none transition-colors bg-zw-bg-primary border border-zw-border text-zw-text-primary focus:ring-2 focus:ring-zw-ring focus:border-zw-border-focus"
          />
          <button
            onClick={handleSend}
            disabled={loading || !input.trim()}
            className="px-3 py-2 rounded-lg text-[11px] font-medium transition-all disabled:opacity-30 disabled:cursor-not-allowed bg-zw-gold/15 border border-zw-gold/25 text-zw-gold hover:bg-zw-gold/25"
          >
            {loading ? '…' : '发送'}
          </button>
        </div>
      </div>
    </div>
  );
}
