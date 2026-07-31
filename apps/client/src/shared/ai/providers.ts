/** AI 服务商预置配置 */

export interface ModelOption {
  id: string;
  label: string;
  deprecated?: boolean;
}

export interface ProviderPreset {
  id: string;
  name: string;
  baseUrl: string;
  models: ModelOption[];
  website: string;
}

export const AI_PROVIDERS: ProviderPreset[] = [
  {
    id: 'deepseek',
    name: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1',
    website: 'https://platform.deepseek.com',
    models: [
      { id: 'deepseek-v4-flash', label: 'V4 Flash — 推荐默认，极速高性价比' },
      { id: 'deepseek-v4-pro', label: 'V4 Pro — 旗舰推理，复杂任务' },
      { id: 'deepseek-chat', label: 'V3.2 Chat (legacy, 7月下线)', deprecated: true },
      { id: 'deepseek-reasoner', label: 'V3.2 Reasoner (legacy, 7月下线)', deprecated: true },
    ],
  },
  {
    id: 'zhipu',
    name: '智谱 AI (GLM)',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    website: 'https://open.bigmodel.cn',
    models: [
      { id: 'glm-5.1', label: 'GLM-5.1 — 最新旗舰' },
      { id: 'glm-5', label: 'GLM-5 — 旗舰助理' },
      { id: 'glm-4-plus', label: 'GLM-4-Plus — 综合能力最强' },
      { id: 'glm-4-long', label: 'GLM-4-Long — 百万级上下文' },
      { id: 'glm-4-flashx', label: 'GLM-4-FlashX — 极速免费' },
      { id: 'glm-4-flash', label: 'GLM-4-Flash — 完全免费' },
      { id: 'glm-4-air', label: 'GLM-4-Air — 轻量低成本' },
      { id: 'glm-z1-air', label: 'GLM-Z1-Air — 深度推理' },
    ],
  },
  {
    id: 'qwen',
    name: '阿里通义千问',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    website: 'https://bailian.console.aliyun.com',
    models: [
      { id: 'qwen-max', label: 'Qwen-Max — 旗舰，对标 GPT-4o' },
      { id: 'qwen-plus', label: 'Qwen-Plus — 中端通用' },
      { id: 'qwen-turbo', label: 'Qwen-Turbo — 超低价高频' },
      { id: 'qwen-long', label: 'Qwen-Long — 千万上下文' },
      { id: 'qwen3-coder-flash', label: 'Qwen3-Coder-Flash — 编程专用' },
    ],
  },
  {
    id: 'moonshot',
    name: '月之暗面 (Kimi)',
    baseUrl: 'https://api.moonshot.cn/v1',
    website: 'https://platform.moonshot.cn',
    models: [
      { id: 'kimi-k2.5', label: 'Kimi K2.5 — 万亿参数旗舰' },
      { id: 'kimi-thinking-preview', label: 'Kimi Thinking — 深度推理' },
      { id: 'moonshot-v1-128k', label: 'Moonshot V1 128K' },
      { id: 'moonshot-v1-32k', label: 'Moonshot V1 32K' },
      { id: 'moonshot-v1-8k', label: 'Moonshot V1 8K' },
    ],
  },
  {
    id: 'siliconflow',
    name: '硅基流动',
    baseUrl: 'https://api.siliconflow.cn/v1',
    website: 'https://cloud.siliconflow.cn',
    models: [
      { id: 'deepseek-ai/DeepSeek-V3', label: 'DeepSeek-V3' },
      { id: 'deepseek-ai/DeepSeek-R1', label: 'DeepSeek-R1 — 推理' },
      { id: 'Qwen/Qwen2.5-72B-Instruct', label: 'Qwen2.5-72B' },
      { id: 'Qwen/Qwen2.5-7B-Instruct', label: 'Qwen2.5-7B — 免费' },
      { id: 'THUDM/glm-4-9b-chat', label: 'GLM-4-9B — 免费' },
      { id: 'Pro/deepseek-ai/DeepSeek-V3', label: 'DeepSeek-V3 Pro' },
    ],
  },
  {
    id: 'minimax',
    name: 'MiniMax',
    baseUrl: 'https://api.minimax.chat/v1',
    website: 'https://platform.minimaxi.com',
    models: [
      { id: 'MiniMax-M2.7', label: 'M2.7 — 最新旗舰' },
      { id: 'MiniMax-M2.5', label: 'M2.5 — 高性能通用' },
      { id: 'MiniMax-M2.1', label: 'M2.1 — 高性能' },
      { id: 'MiniMax-01', label: 'MiniMax-01 — 多模态' },
    ],
  },
  {
    id: 'baidu',
    name: '百度文心',
    baseUrl: 'https://qianfan.baidubce.com/v2',
    website: 'https://console.bce.baidu.com/qianfan',
    models: [
      { id: 'ernie-4.5-turbo', label: 'ERNIE-4.5-Turbo — 旗舰' },
      { id: 'ernie-4.5-8k', label: 'ERNIE-4.5-8K' },
      { id: 'ernie-speed-8k', label: 'ERNIE-Speed-8K — 永久免费' },
    ],
  },
  {
    id: 'tencent',
    name: '腾讯混元',
    baseUrl: 'https://hunyuan.tencentcloudapi.com/v1',
    website: 'https://console.cloud.tencent.com/hunyuan',
    models: [
      { id: 'hunyuan-turbo', label: '混元 Turbo — 极速' },
      { id: 'hunyuan-pro', label: '混元 Pro — 旗舰' },
      { id: 'hunyuan-lite', label: '混元 Lite — 轻量' },
    ],
  },
  {
    id: 'xfyun',
    name: '讯飞星火',
    baseUrl: 'https://spark-api-open.xf-yun.com/v1',
    website: 'https://xinghuo.xfyun.cn',
    models: [
      { id: '4.0Ultra', label: '星火 4.0 Ultra — 旗舰' },
      { id: 'generalv3.5', label: '星火 3.5 — 通用' },
      { id: 'generalv3', label: '星火 3.0 — 基础' },
    ],
  },
  {
    id: 'doubao',
    name: '火山引擎 (豆包)',
    baseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    website: 'https://console.volcengine.com/ark',
    models: [
      { id: 'doubao-pro-32k', label: 'Doubao Pro 32K' },
      { id: 'doubao-pro-128k', label: 'Doubao Pro 128K' },
      { id: 'doubao-lite-32k', label: 'Doubao Lite 32K — 免费' },
    ],
  },
  {
    id: 'openai',
    name: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    website: 'https://platform.openai.com',
    models: [
      { id: 'gpt-4o', label: 'GPT-4o — 旗舰多模态' },
      { id: 'gpt-4o-mini', label: 'GPT-4o-mini — 轻量通用' },
      { id: 'gpt-4.1', label: 'GPT-4.1 — 1M 上下文' },
      { id: 'gpt-4.1-mini', label: 'GPT-4.1-mini' },
      { id: 'gpt-4.1-nano', label: 'GPT-4.1-nano — 极致低成本' },
      { id: 'o3', label: 'o3 — 深度推理' },
      { id: 'o4-mini', label: 'o4-mini — 推理轻量' },
    ],
  },
  {
    id: 'anthropic',
    name: 'Anthropic (Claude)',
    baseUrl: 'https://api.anthropic.com/v1',
    website: 'https://console.anthropic.com',
    models: [
      { id: 'claude-sonnet-4-20250514', label: 'Claude Sonnet 4 — 均衡主力' },
      { id: 'claude-opus-4-20250514', label: 'Claude Opus 4 — 顶级推理' },
      { id: 'claude-3-5-haiku-20241022', label: 'Claude 3.5 Haiku — 高速轻量' },
    ],
  },
  {
    id: 'google',
    name: 'Google Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    website: 'https://ai.google.dev',
    models: [
      { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro — 旗舰' },
      { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash — 极速' },
      { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash Lite — 超轻量' },
    ],
  },
];

/** 自定义服务商的占位 ID */
export const CUSTOM_PROVIDER_ID = 'custom';

/** 根据 providerId 查找预置配置 */
export function getProviderById(id: string): ProviderPreset | undefined {
  return AI_PROVIDERS.find((p) => p.id === id);
}

interface RemoteProvider {
  id: string;
  name: string;
  base_url: string;
  models: ModelOption[];
}

/** 从后端拉取远程模型配置，失败时返回本地预置配置 */
export async function loadRemoteProviders(): Promise<ProviderPreset[]> {
  try {
    const { getLLMConfig } = await import('@/shared/api/config');
    const config = await getLLMConfig();
    return (config.providers as unknown as RemoteProvider[]).map((p) => ({
      id: p.id,
      name: p.name,
      baseUrl: p.base_url,
      website: getProviderById(p.id)?.website ?? '',
      models: p.models,
    }));
  } catch {
    return AI_PROVIDERS;
  }
}
