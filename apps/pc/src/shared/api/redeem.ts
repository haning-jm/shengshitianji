import { request } from './client';

export interface RedeemResponse {
  ok: boolean;
  times: number;
  remaining: number;
}

export async function redeemCode(code: string): Promise<RedeemResponse> {
  return request<RedeemResponse>('/redeem', {
    method: 'POST',
    body: JSON.stringify({ code: code.trim() }),
  });
}
