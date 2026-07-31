import { getServerQuota } from '@/shared/api/quota';

export interface Quota {
  freeTotal: number;
  freeUsed: number;
  paidTotal: number;
  paidUsed: number;
  remaining: number;
}

export async function getQuota(): Promise<Quota> {
  const q = await getServerQuota();
  return {
    freeTotal: q.free_total,
    freeUsed: q.free_used,
    paidTotal: q.paid_total,
    paidUsed: q.paid_used,
    remaining: q.remaining,
  };
}

export async function canUseAI(): Promise<boolean> {
  const q = await getServerQuota();
  return q.remaining > 0;
}
