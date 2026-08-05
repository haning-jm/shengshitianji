import { useCallback, useEffect, useState } from 'react';
import { getQuota, type Quota } from '@/shared/ai/quota';
import type { ApiError } from '@/shared/api/client';
import { PayModal } from './PayModal';

interface AIQuotaBarProps {
  refreshKey?: number;
}

export function AIQuotaBar({ refreshKey }: AIQuotaBarProps = {}) {
  const [quota, setQuota] = useState<Quota | null>(null);
  const [loading, setLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);
  const [showPay, setShowPay] = useState(false);

  // 提取 loadQuota 为 useCallback，便于失败后重试与 PayModal 付款成功后复用
  const loadQuota = useCallback(() => {
    setLoading(true);
    setUnauthorized(false);
    getQuota()
      .then(q => { setQuota(q); setLoading(false); })
      .catch(err => {
        console.error('获取配额失败:', err);
        // 未登录（无 token）时后端返回 401：网页端不再自动游客登录，
        // 这里提示注册登录，而不是让用户反复点"重试"
        if (err instanceof Error && (err as ApiError).status === 401) {
          setUnauthorized(true);
        }
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    loadQuota();
  }, [refreshKey, loadQuota]);

  const remaining = quota?.remaining ?? 0;

  return (
    <>
      <div className="flex items-center justify-between bg-zw-bg-secondary rounded-lg px-4 py-3 border border-zw-border">
        {loading ? (
          <div className="text-sm text-zw-text-secondary">AI 解读剩余 <span className="text-zw-text-tertiary">加载中...</span></div>
        ) : unauthorized ? (
          <div className="text-sm text-zw-text-secondary">登录后可使用 AI 解读 <span className="text-zw-danger">（未登录）</span></div>
        ) : quota ? (
          <div className="text-sm text-zw-text-secondary">
            AI 解读剩余 <span className="text-zw-accent font-semibold">{remaining}</span> 次
          </div>
        ) : (
          // 加载失败时提供"重试"按钮，避免用户需重启应用才能恢复
          <div className="flex items-center gap-2">
            <span className="text-sm text-zw-danger">配额加载失败</span>
            <button
              onClick={loadQuota}
              className="px-2 py-0.5 rounded-md bg-zw-accent text-white text-xs active:scale-95 transition-transform"
            >
              重试
            </button>
          </div>
        )}
        {!loading && quota && remaining === 0 ? (
          <button
            onClick={() => setShowPay(true)}
            className="px-3 py-1.5 rounded-md bg-zw-danger text-white text-sm active:scale-95 transition-transform"
          >
            充值
          </button>
        ) : (
          !loading && quota && <span className="text-xs text-zw-text-tertiary">每次消耗 1 次</span>
        )}
      </div>
      {showPay && <PayModal onClose={() => setShowPay(false)} />}
    </>
  );
}
