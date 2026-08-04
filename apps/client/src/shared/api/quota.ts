import { request } from './client';
import { ENDPOINTS } from './endpoints';

export interface QuotaResponse {
  free_total: number;
  free_used: number;
  paid_total: number;
  paid_used: number;
  remaining: number;
}

export async function getServerQuota(): Promise<QuotaResponse> {
  return request<QuotaResponse>(ENDPOINTS.quota);
}

// 注意：consumeServerQuota 已移除。
// 后端 /quota/consume 接口已标记 deprecated（仅查询不扣减，不实际消耗额度）。
// 实际扣减由 /interpret 接口在流式响应前原子完成，前端无需手动调用 consume。
