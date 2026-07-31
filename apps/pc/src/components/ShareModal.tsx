import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShareCardCanvas, captureShareCard, downloadDataURL, buildShareText } from './ShareCardCanvas';
import type { ZiweiChart } from '@/core/ziwei/types';
import { toast } from '@/components/ui/toast';
import { invoke } from '@tauri-apps/api/core';

interface ShareModalProps {
  open: boolean;
  onClose: () => void;
  chart: ZiweiChart | null;
  highlight?: string;
}

export function ShareModal({ open, onClose, chart, highlight }: ShareModalProps) {
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState<'text' | 'image' | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  const copyShareText = async () => {
    if (!chart) return;
    try {
      await navigator.clipboard.writeText(buildShareText(chart));
      setCopied('text');
      setTimeout(() => setCopied(null), 2000);
    } catch (err) {
      console.error('复制分享文案失败', err);
      toast('复制失败，请手动截图或保存图片', 'error');
    }
  };

  const downloadImage = async () => {
    setDownloading(true);
    try {
      const dataURL = await captureShareCard();
      if (!dataURL) {
        toast('图片生成失败，请截图保存或刷新重试', 'error');
        return;
      }
      const base64Data = dataURL.split(',')[1] ?? '';
      const defaultName = `紫微命盘_${Date.now()}.png`;
      if (window.__TAURI_INTERNALS__) {
        // Tauri 环境：调用原生保存对话框
        const saved = await invoke<string | null>('save_image_file', { base64Data, defaultName });
        if (saved) toast('已保存到：' + saved, 'success');
      } else {
        // 浏览器降级：用 <a download>
        downloadDataURL(dataURL, defaultName);
        toast('已下载', 'success');
      }
    } catch (err) {
      console.error('分享图保存失败', err);
      toast('保存失败：' + (err instanceof Error ? err.message : String(err)), 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)' }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="rounded-2xl overflow-hidden w-full max-w-[680px] max-h-[92vh] overflow-y-auto bg-zw-bg-primary"
            style={{
              boxShadow: '0 24px 60px rgba(0,0,0,0.3)',
            }}
          >
            <div
              className="flex items-center justify-between"
              style={{
                padding: '14px 18px',
                borderBottom: '1px solid var(--zw-border)',
              }}
            >
              <div
                className="text-sm font-semibold text-zw-text-primary tracking-widest"
              >
                ✦ 分享命盘
              </div>
              <button
                onClick={onClose}
                className="w-7 h-7 rounded-full border-none text-zw-text-secondary text-base leading-none flex items-center justify-center"
                style={{ background: 'rgba(128,128,128,0.1)' }}
              >
                ×
              </button>
            </div>

            <div
              className="flex justify-center overflow-x-auto bg-zw-bg-secondary"
              style={{ padding: '20px' }}
            >
              {chart && <ShareCardCanvas chart={chart} highlight={highlight} />}
            </div>

            <div
              className="text-center text-zw-text-tertiary"
              style={{ padding: '0 20px 12px', fontSize: '11px', letterSpacing: '0.05em' }}
            >
              ↑ 保存图片即可分享到朋友圈 / 微信 / 抖音 / 小红书
            </div>

            <div className="flex flex-col gap-2.5" style={{ padding: '0 20px 20px' }}>
              <button
                onClick={downloadImage}
                disabled={downloading}
                className="w-full py-3.5 rounded-[10px] border-none text-white text-sm font-semibold disabled:opacity-70"
                style={{
                  background: 'linear-gradient(135deg, #d4a948 0%, #b8922a 100%)',
                  letterSpacing: '0.15em',
                  boxShadow: '0 4px 12px rgba(184,146,42,0.3)',
                }}
              >
                {downloading ? '生成中…' : '⬇ 下载分享图'}
              </button>

              <button
                onClick={copyShareText}
                disabled={!chart}
                className="w-full py-3 rounded-[10px] border text-sm font-semibold disabled:opacity-50 transition-colors"
                style={{
                  borderColor: 'rgba(184,146,42,0.4)',
                  color: '#8b6a14',
                  background: 'rgba(184,146,42,0.06)',
                  letterSpacing: '0.12em',
                }}
              >
                {copied === 'text' ? '✓ 已复制分享文案' : '⎘ 复制分享文案'}
              </button>

              <button
                onClick={() => window.print()}
                disabled={!chart}
                className="w-full py-3 rounded-[10px] border text-sm font-semibold disabled:opacity-50 transition-colors"
                style={{
                  borderColor: 'rgba(128,128,128,0.3)',
                  color: 'var(--zw-text-secondary)',
                  background: 'rgba(128,128,128,0.05)',
                  letterSpacing: '0.12em',
                }}
              >
                ⎙ 打印命盘
              </button>

              <div
                className="rounded-lg mt-1"
                style={{
                  fontSize: '11px',
                  color: '#a89b7c',
                  lineHeight: 1.7,
                  padding: '10px 12px',
                  background: 'rgba(184,146,42,0.05)',
                }}
              >
                <div style={{ marginBottom: '4px', fontWeight: 600, color: '#8b6a14' }}>使用提示：</div>·
                下载图片可发朋友圈 / 抖音 / 小红书
                <br />· 复制文案可发送给微信好友或笔记
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
