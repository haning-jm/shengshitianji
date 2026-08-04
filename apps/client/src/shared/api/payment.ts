import { request } from './client';
import { ENDPOINTS } from './endpoints';

export interface QrcodeResponse {
  url: string;
}

export async function getPaymentQrcode(): Promise<QrcodeResponse> {
  return request<QrcodeResponse>(ENDPOINTS.paymentQrcode);
}