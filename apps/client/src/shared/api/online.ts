import { request } from './client';
import { getUserId } from './auth';
import { ENDPOINTS } from './endpoints';

const HEARTBEAT_INTERVAL_MS = 30_000;
let _heartbeatTimer: ReturnType<typeof setInterval> | null = null;

/** 启动心跳定时器。幂等，重复调用不会创建多个定时器。返回清理函数 */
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
