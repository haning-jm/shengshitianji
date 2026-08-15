import { request } from './client';
import { getUserId, getFingerprint } from './auth';
import { ENDPOINTS } from './endpoints';

const HEARTBEAT_INTERVAL_MS = 30_000;
let _heartbeatTimer: ReturnType<typeof setInterval> | null = null;
let _guestTimer: ReturnType<typeof setInterval> | null = null;

/** 启动用户心跳定时器。幂等，重复调用不会创建多个定时器。返回清理函数 */
export function startOnlineHeartbeat(): () => void {
  if (_heartbeatTimer) {
    // 已有心跳在运行，不重复创建
    return () => stopHeartbeat();
  }
  sendHeartbeat();
  _heartbeatTimer = setInterval(sendHeartbeat, HEARTBEAT_INTERVAL_MS);
  return () => stopHeartbeat();
}

function stopHeartbeat(): void {
  if (_heartbeatTimer) {
    clearInterval(_heartbeatTimer);
    _heartbeatTimer = null;
  }
}

async function sendHeartbeat(): Promise<void> {
  const userId = getUserId();
  if (!userId) return;
  try {
    await request(ENDPOINTS.onlineHeartbeat, {
      method: 'POST',
      body: JSON.stringify({ user_id: userId }),
    });
  } catch {
    // 心跳失败不影响业务，静默忽略
  }
}

/**
 * 启动匿名访客心跳（网页端游客记录，不分配用户 id）。
 * 网页端不创建游客用户，仅按设备指纹上报活跃，供后台统计在线/访客列表。
 * 幂等，重复调用不会创建多个定时器。返回清理函数
 */
export function startGuestHeartbeat(): () => void {
  if (_guestTimer) {
    return () => stopGuestHeartbeat();
  }
  void sendGuestHeartbeat();
  _guestTimer = setInterval(sendGuestHeartbeat, HEARTBEAT_INTERVAL_MS);
  return () => stopGuestHeartbeat();
}

function stopGuestHeartbeat(): void {
  if (_guestTimer) {
    clearInterval(_guestTimer);
    _guestTimer = null;
  }
}

async function sendGuestHeartbeat(): Promise<void> {
  try {
    const deviceId = await getFingerprint();
    await request(ENDPOINTS.guestHeartbeat, {
      method: 'POST',
      body: JSON.stringify({ device_id: deviceId, platform: 'web' }),
    });
  } catch {
    // 心跳失败不影响业务，静默忽略
  }
}
