import { request } from './client';
import type { ProviderPreset } from '@/shared/ai/providers';

export interface LLMConfigResponse {
  default_provider_id: string;
  default_model_id: string;
  providers: ProviderPreset[];
}

export async function getLLMConfig(): Promise<LLMConfigResponse> {
  return request<LLMConfigResponse>('/config/llm');
}
