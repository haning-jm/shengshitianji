import { request } from './client';

export interface QrcodeResponse {
  url: string;
}

export async function getPaymentQrcode(): Promise<QrcodeResponse> {
  return request<QrcodeResponse>('/payment/qrcode');
}
