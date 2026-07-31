import { useState, useEffect } from 'react';
import { getUserId } from '@/shared/api/auth';
import { getPaymentQrcode } from '@/shared/api/payment';
import { API_BASE_URL } from '@/shared/api/client';

interface PayModalProps {
  onClose: () => void;
}

export function PayModal({ onClose }: PayModalProps) {
  const [qrcodeUrl, setQrcodeUrl] = useState('');
  const [qrcodeError, setQrcodeError] = useState(false);

  const userId = getUserId();

  const loadQrcode = () => {
    setQrcodeError(false);
    getPaymentQrcode()
      .then((res) => {
        const url = res.url.startsWith('http') ? res.url : API_BASE_URL + res.url;
        setQrcodeUrl(url);
      })
      .catch(() => { setQrcodeError(true); });
  };

  useEffect(() => {
    loadQrcode();
  }, []);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-zw-bg-secondary rounded-xl border border-zw-border p-5 space-y-4 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-center relative">
          <h3 className="text-lg font-semibold text-zw-text-primary">打赏获取解读次数</h3>
          <button onClick={onClose} className="absolute right-0 text-zw-text-tertiary text-2xl leading-none">&times;</button>
        </div>

        <p className="text-sm text-zw-text-secondary">
          免费次数已用完，每次解读消耗 <span className="text-zw-accent font-semibold">1 次</span>。
        </p>

        <div className="bg-zw-bg-primary rounded-lg p-4 border border-zw-border space-y-3">
          <p className="text-xs text-zw-text-secondary">1 元赠予 1 次解读次数，扫码打赏即可</p>
          {qrcodeError ? (
            <div className="w-48 h-48 mx-auto rounded border border-zw-border flex flex-col items-center justify-center gap-2">
              <span className="text-xs text-zw-danger">二维码加载失败</span>
              <button
                onClick={loadQrcode}
                className="px-2 py-1 rounded bg-zw-accent text-white text-xs"
              >
                重试
              </button>
            </div>
          ) : qrcodeUrl ? (
            <img
              src={qrcodeUrl}
              alt="收款二维码"
              className="w-48 h-48 mx-auto rounded border border-zw-border"
            />
          ) : (
            <div className="w-48 h-48 mx-auto bg-zw-bg-primary rounded border border-zw-border flex items-center justify-center">
              <span className="text-xs text-zw-text-tertiary">加载中...</span>
            </div>
          )}
          <p className="text-xs text-zw-text-secondary leading-relaxed">
            请付款时备注：<span className="text-zw-accent font-semibold select-all">{userId !== null ? userId : '未登录'}</span>
            ，付款后 1-5 分钟再次提问
          </p>
        </div>
      </div>
    </div>
  );
}
