import { request } from './client';
import { ENDPOINTS } from './endpoints';

export interface LLMModelItem {
  id: string;
  label: string | null;
  deprecated: boolean | null;
}

export interface LLMProviderItem {
  id: string;
  name: string;
  base_url: string;
  models: LLMModelItem[];
}

export interface LLMConfigResponse {
  default_provider_id: string;
  default_model_id: string;
  providers: LLMProviderItem[];
}

/** 从后端拉取 LLM 配置（不含 API Key） */
export async function getLLMConfig(): Promise<LLMConfigResponse> {
  return request<LLMConfigResponse>(ENDPOINTS.llmConfig);
}
