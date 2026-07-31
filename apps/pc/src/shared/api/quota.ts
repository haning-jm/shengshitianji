import { request } from './client';

export interface QuotaResponse {
  free_total: number;
  free_used: number;
  paid_total: number;
  paid_used: number;
  remaining: number;
}

export async function getServerQuota(): Promise<QuotaResponse> {
  return request<QuotaResponse>('/quota');
}
