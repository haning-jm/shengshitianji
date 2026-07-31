import { request } from './client';
import { getUserId } from './auth';

const HEARTBEAT_INTERVAL_MS = 30_000;

export function startOnlineHeartbeat(): void {
  sendHeartbeat();
  setInterval(sendHeartbeat, HEARTBEAT_INTERVAL_MS);
}

async function sendHeartbeat(): Promise<void> {
  const userId = getUserId();
  if (!userId) return;
  try {
    await request('/online-users/heartbeat', {
      method: 'POST',
      body: JSON.stringify({ user_id: userId }),
    });
  } catch {
    // 心跳失败不影响业务，静默忽略
  }
}
