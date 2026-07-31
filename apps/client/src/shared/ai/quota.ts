import { getServerQuota } from '@/shared/api/quota';

/** 用户配额信息，与后端 QuotaResponse 一一对应 */
export interface Quota {
  freeTotal: number;
  freeUsed: number;
  paidTotal: number;
  paidUsed: number;
  remaining: number;
}

/** 拉取用户当前配额，自动做 snake_case → camelCase 字段映射 */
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

/** 检查用户是否还有可用额度（不扣减） */
export async function canUseAI(): Promise<boolean> {
  const q = await getServerQuota();
  return q.remaining > 0;
}

// 注意：consumeAI / addPaidTimes 已移除。
// - 后端 /quota/consume 接口已标记 deprecated（仅查询不扣减），不再调用。
// - 实际扣减由 /interpret 接口在流式响应前原子完成，前端无需手动 consume。
// - 充值请使用 redeemCode()（@/shared/api/redeem）。
