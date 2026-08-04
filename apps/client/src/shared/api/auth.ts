import { request } from './client';
import { ENDPOINTS } from './endpoints';

const DEVICE_ID_KEY = 'zw_device_id';
const FINGERPRINT_KEY = 'zw_fingerprint';

export const TOKEN_KEY = 'zw_access_token';
export const USER_ID_KEY = 'zw_user_id';
export const USERNAME_KEY = 'zw_username';

export function setToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // localStorage 不可用（隐私模式/配额满等）时静默忽略，不中断登录流程
  }
}
export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}
export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

export interface GuestLoginResponse {
  access_token: string;
  user_id: number;
  is_registered: boolean;
}

export interface AuthResponse {
  access_token: string;
  user_id: number;
  username: string;
}

export interface UserInfoResponse {
  user_id: number;
  username: string | null;
  is_registered: boolean;
  remaining: number;
}

// ==================== 浏览器指纹 ====================

async function generateFingerprint(): Promise<string> {
  const cached = localStorage.getItem(FINGERPRINT_KEY);
  if (cached && /^fp_[a-fA-F0-9]{16,}$/.test(cached)) {
    return cached;
  }

  const components: string[] = [];

  // Canvas 指纹
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 200;
    canvas.height = 50;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.textBaseline = 'top';
      ctx.font = '14px Arial';
      ctx.fillStyle = '#f60';
      ctx.fillRect(125, 1, 62, 20);
      ctx.fillStyle = '#069';
      ctx.fillText('紫微斗数!<@ZW>', 2, 15);
      ctx.fillStyle = 'rgba(102, 204, 0, 0.7)';
      ctx.fillText('紫微斗数!<@ZW>', 4, 17);
      const data = canvas.toDataURL();
      components.push(data.slice(data.length - 200));
    }
  } catch { /* ignore */ }

  // WebGL 渲染器
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    if (gl) {
      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
      if (debugInfo) {
        components.push(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '');
      }
    }
  } catch { /* ignore */ }

  // 屏幕信息
  components.push(`${screen.width}x${screen.height}x${screen.colorDepth}`);

  // 时区 + 语言 + 平台
  components.push(Intl.DateTimeFormat().resolvedOptions().timeZone || '');
  components.push(navigator.language || '');
  components.push(navigator.platform || '');

  const raw = components.join('|');
  const hash = await sha256(raw);
  const fp = `fp_${hash.slice(0, 16)}`;
  localStorage.setItem(FINGERPRINT_KEY, fp);
  return fp;
}

async function sha256(message: string): Promise<string> {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function getFingerprint(): Promise<string> {
  return generateFingerprint();
}

// ==================== Guest Login ====================

export async function getOrCreateDeviceId(): Promise<string> {
  const cached = localStorage.getItem(DEVICE_ID_KEY);
  if (cached && /^hw_[a-zA-Z0-9]{8,}$/.test(cached) && cached.length <= 64) {
    return cached;
  }

  const fallback = typeof crypto !== 'undefined' && crypto.randomUUID
    ? `hw_${crypto.randomUUID().replace(/[^a-zA-Z0-9]/g, '')}`
    : `hw_${Math.random().toString(36).slice(2).replace(/[^a-zA-Z0-9]/g, '')}${Date.now().toString(36)}`;
  localStorage.setItem(DEVICE_ID_KEY, fallback);
  return fallback;
}

export async function loginGuest(): Promise<GuestLoginResponse> {
  // 网页端用浏览器指纹作为 device_id
  const fingerprint = await generateFingerprint();
  const data = await request<GuestLoginResponse>(ENDPOINTS.guestLogin, {
    method: 'POST',
    body: JSON.stringify({ device_id: fingerprint, platform: 'web' }),
  });
  setToken(data.access_token);
  localStorage.setItem(USER_ID_KEY, String(data.user_id));
  // 已注册用户回访，拉取用户名；游客登录则清除可能残留的旧用户名
  if (data.is_registered) {
    try {
      const me = await request<UserInfoResponse>(ENDPOINTS.me);
      if (me.username) {
        localStorage.setItem(USERNAME_KEY, me.username);
      } else {
        localStorage.removeItem(USERNAME_KEY);
      }
    } catch {
      localStorage.removeItem(USERNAME_KEY);
    }
  } else {
    localStorage.removeItem(USERNAME_KEY);
  }
  return data;
}

// ==================== Register / Login ====================

export async function register(
  username: string,
  password: string,
): Promise<AuthResponse> {
  const fingerprint = await generateFingerprint();
  const data = await request<AuthResponse>(ENDPOINTS.register, {
    method: 'POST',
    body: JSON.stringify({ username, password, fingerprint }),
  });
  setToken(data.access_token);
  localStorage.setItem(USER_ID_KEY, String(data.user_id));
  localStorage.setItem(USERNAME_KEY, data.username);
  return data;
}

export async function login(
  username: string,
  password: string,
): Promise<AuthResponse> {
  const data = await request<AuthResponse>(ENDPOINTS.login, {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  setToken(data.access_token);
  localStorage.setItem(USER_ID_KEY, String(data.user_id));
  localStorage.setItem(USERNAME_KEY, data.username);
  return data;
}

export async function getUserInfo(): Promise<UserInfoResponse> {
  return request<UserInfoResponse>(ENDPOINTS.me);
}

// ==================== Helpers ====================

export function getAccessToken(): string | null {
  return getToken();
}

export function getUserId(): number | null {
  const raw = localStorage.getItem(USER_ID_KEY);
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function getUsername(): string | null {
  return localStorage.getItem(USERNAME_KEY);
}

export function isRegistered(): boolean {
  // 必须同时存在有效 token 与用户名，才认为已注册；
  // 避免 token 过期或游客登录后残留旧 username 导致误判。
  return !!getToken() && !!localStorage.getItem(USERNAME_KEY);
}

export function clearAuth(): void {
  clearToken();
  localStorage.removeItem(USER_ID_KEY);
  localStorage.removeItem(USERNAME_KEY);
}