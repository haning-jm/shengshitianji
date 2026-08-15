/** 后端 API 端点路径常量（不含 baseUrl） */
export const ENDPOINTS = {
  guestLogin: '/auth/guest',
  login: '/auth/login',
  register: '/auth/register',
  me: '/auth/me',
  llmConfig: '/config/llm',
  paymentQrcode: '/payment/qrcode',
  quota: '/quota',
  onlineHeartbeat: '/online-users/heartbeat',
  guestHeartbeat: '/online-users/guest-heartbeat',
  version: '/version',
  interpret: '/interpret',
} as const;
