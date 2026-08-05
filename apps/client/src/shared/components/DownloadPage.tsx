import { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { ROUTES } from '@/shared/constants/routes';
import { getAppVersion, type AppVersionInfo } from '@/shared/api/update';

type PlatformKey = 'android' | 'ios' | 'harmonyos' | 'windows';

function qrImageUrl(url: string): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=4&data=${encodeURIComponent(url)}`;
}

interface PlatformConf {
  key: PlatformKey;
  name: string;
  label: string;
  color: string;
  svgD: string;
  fillIcon: boolean;
  sysReq: string;
}

const QR_PLATFORMS: PlatformKey[] = ['android', 'ios', 'harmonyos'];

const PLATFORMS: PlatformConf[] = [
  {
    key: 'windows', name: 'Windows', label: '桌面电脑', color: '#00A4EF',
    fillIcon: true,
    sysReq: 'Windows 10 64位及以上',
    svgD: 'M3 5l7-1v7H3V5zM10 4l11-2v8H10V4zM3 12h7v7l-7-1v-6zM10 12h11v8l-11-2v-6z',
  },
  {
    key: 'harmonyos', name: 'HarmonyOS', label: '华为手机', color: '#FF5722',
    fillIcon: false,
    sysReq: 'HarmonyOS 3.0及以上',
    svgD: 'M12 2a10 10 0 1010 10A10 10 0 0012 2zm0 3a1.5 1.5 0 111.5 1.5A1.5 1.5 0 0112 5zm0 3a4 4 0 014 4v1H8v-1a4 4 0 014-4zm-4 6h8v2H8v-2z',
  },
  {
    key: 'android', name: 'Android', label: '安卓手机', color: '#3DDC84',
    fillIcon: false,
    sysReq: 'Android 7.0及以上',
    svgD: 'M6 9v6a2 2 0 002 2h8a2 2 0 002-2V9M6 9a6 6 0 0112 0M6 9H4a1 1 0 00-1 1v3a1 1 0 001 1h2m14-5h2a1 1 0 011 1v3a1 1 0 01-1 1h-2M8 13h.01M16 13h.01M9 17v2m6-2v2',
  },
  {
    key: 'ios', name: 'iOS', label: '苹果手机', color: '#A0A0A0',
    fillIcon: true,
    sysReq: 'iOS 13.0及以上',
    svgD: 'M17.05 12.04c-.03-2.6 2.12-3.85 2.22-3.91-1.21-1.77-3.09-2.01-3.76-2.04-1.6-.16-3.12.94-3.93.94-.81 0-2.06-.92-3.39-.89-1.74.03-3.35 1.01-4.25 2.57-1.81 3.14-.46 7.79 1.3 10.34.86 1.25 1.89 2.65 3.23 2.6 1.3-.05 1.79-.84 3.36-.84 1.57 0 2.01.84 3.39.81 1.4-.03 2.28-1.27 3.13-2.53.98-1.45 1.39-2.85 1.41-2.92-.03-.01-2.71-1.04-2.74-4.13zM14.5 4.5c.72-.87 1.2-2.08 1.07-3.28-1.03.04-2.28.69-3.02 1.56-.66.77-1.24 2-1.08 3.18 1.15.09 2.31-.59 3.03-1.46z',
  },
];

export function DownloadPage() {
  const [versionInfo, setVersionInfo] = useState<AppVersionInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [qrFailed, setQrFailed] = useState(false);
  const [selected, setSelected] = useState<PlatformKey>('android');
  const [activeQr, setActiveQr] = useState<PlatformKey>('android');
  const location = useLocation();

  const fetchVersion = useCallback(() => {
    setLoading(true);
    setError('');
    getAppVersion()
      .then((info) => {
        setVersionInfo(info);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : '未知错误');
        setLoading(false);
      });
  }, []);

  // 每次切到下载页时重新获取版本信息（KeepAlive 下组件不会重新挂载）
  useEffect(() => {
    if (location.pathname !== ROUTES.download) return;
    fetchVersion();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const ua = navigator.userAgent;
  useEffect(() => {
    if (/Windows/i.test(ua) && !/Android|iPhone|iPad|iPod/i.test(ua)) {
      setSelected('windows');
      setActiveQr('android');
    } else if (/iPhone|iPad|iPod/i.test(ua)) {
      setSelected('ios');
      setActiveQr('ios');
    }
  }, [ua]);

  const getUrl = (k: PlatformKey): string => {
    if (k === 'android') return versionInfo?.downloadUrl ?? '';
    if (k === 'ios') return versionInfo?.ios?.downloadUrl ?? '';
    if (k === 'harmonyos') return versionInfo?.downloadUrl ?? '';
    return versionInfo?.windows?.downloadUrl ?? '';
  };
  const getVersion = (k: PlatformKey): string => {
    if (k === 'android') return versionInfo?.version ?? '';
    if (k === 'ios') return versionInfo?.ios?.version ?? '';
    if (k === 'harmonyos') return versionInfo?.version ?? '';
    return versionInfo?.windows?.version ?? '';
  };

  const qrUrl = getUrl(activeQr);
  const qrVersion = getVersion(activeQr);
  const qrMeta = PLATFORMS.find((p) => p.key === activeQr)!;

  return (
    <div className="h-full flex flex-col bg-zw-bg-primary relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none select-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-zw-gold/3 blur-[120px]" />
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-purple-500/4 blur-[100px]" />
      </div>

      <div className="relative flex-1 min-h-0 flex flex-col items-center justify-start pt-3 sm:pt-4 px-4 sm:px-8 pb-3 gap-3 sm:gap-4 overflow-y-auto no-scrollbar">
        <div className="text-center">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-zw-text-primary tracking-tight">
            <span className="text-zw-gold">盛世天机</span>
          </h1>
        </div>

        {/* 错误提示 + 重试按钮 */}
        {error && (
          <div className="flex items-center gap-2 bg-zw-danger/10 border border-zw-danger/20 rounded-lg px-4 py-2">
            <span className="text-xs text-zw-danger">{error}</span>
            <button
              onClick={fetchVersion}
              className="px-3 py-1 text-xs rounded-md bg-zw-accent text-white hover:bg-zw-accent-hover transition-colors"
            >
              重试
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 w-full max-w-3xl">
          {PLATFORMS.map((p) => {
            const url = getUrl(p.key);
            const ver = getVersion(p.key);
            const hasUrl = !!url && !loading;
            const isSelected = selected === p.key;

            return (
              <div
                key={p.key}
                onClick={() => { setSelected(p.key); setActiveQr(p.key); }}
                className="flex flex-col items-center gap-2.5 p-3 sm:p-5 rounded-2xl cursor-pointer transition-all duration-300"
                style={{
                  backgroundColor: isSelected ? `${p.color}10` : undefined,
                  border: isSelected ? `2px solid ${p.color}` : '1px solid var(--zw-border-subtle)',
                  boxShadow: isSelected ? `0 0 24px ${p.color}20` : undefined,
                }}
              >
                <div
                  className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: isSelected ? `${p.color}25` : `${p.color}12` }}
                >
                  <svg className="w-5 h-5 sm:w-6 sm:h-6" fill={p.fillIcon ? 'currentColor' : 'none'}
                    viewBox="0 0 24 24" stroke={p.fillIcon ? 'none' : 'currentColor'} strokeWidth={1.8}
                    style={{ color: p.color }}>
                    <path strokeLinecap="round" strokeLinejoin="round" d={p.svgD} />
                  </svg>
                </div>
                <p className={`text-sm sm:text-base font-semibold transition-colors ${isSelected ? 'text-zw-text-primary' : 'text-zw-text-secondary'}`}>
                  {p.name}
                </p>
                <p className="text-[0.6rem] sm:text-[0.65rem] text-zw-text-tertiary -mt-1.5">{p.label}</p>
                {isSelected && (
                  <p className="text-[0.55rem] sm:text-[0.6rem] text-zw-text-tertiary/70 -mt-1"
                    style={{ color: `${p.color}99` }}>
                    {p.sysReq}
                  </p>
                )}
                {hasUrl ? (
                  <div className="flex flex-col items-center gap-1.5 mt-auto">
                    {ver && (
                      <span className="px-2 py-0.5 rounded-md text-[0.55rem] font-medium bg-zw-gold-soft text-zw-gold">
                        v{ver}
                      </span>
                    )}
                    <a
                      href={url}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl text-white text-xs sm:text-sm font-semibold transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0"
                      style={{
                        background: `linear-gradient(135deg, ${p.color}, ${p.color}cc)`,
                        boxShadow: `0 4px 16px ${p.color}30`,
                      }}
                    >
                      <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
                      </svg>
                      下载
                    </a>
                  </div>
                ) : loading ? (
                  <div className="mt-auto w-4 h-4 border-2 border-zw-gold/30 border-t-zw-gold rounded-full animate-spin" />
                ) : (
                  <span className="mt-auto text-[0.6rem] text-zw-text-tertiary bg-zw-bg-tertiary/30 px-3 py-1 rounded-full">
                    即将上线
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-4">
          {qrUrl && QR_PLATFORMS.includes(activeQr) && (
            <div className="hidden sm:flex flex-col items-center gap-2">
              <button
                onClick={() => {
                  const idx = QR_PLATFORMS.indexOf(activeQr);
                  setActiveQr(QR_PLATFORMS[(idx + 1) % QR_PLATFORMS.length]);
                }}
                className="w-40 h-40 bg-white rounded-2xl p-2 shadow-md cursor-pointer hover:shadow-lg transition-shadow"
                title="点击切换平台二维码"
              >
                {!qrFailed ? (
                  <img src={qrImageUrl(qrUrl)} alt="扫码下载" className="w-full h-full rounded-xl"
                    onError={() => setQrFailed(true)} />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-sm text-gray-400 bg-gray-50 rounded-xl">
                    扫码
                  </div>
                )}
              </button>
              {qrVersion && (
                <span className="text-lg text-zw-text-tertiary">
                  <span style={{ color: qrMeta.color }}>{qrMeta.name}</span>
                  <span className="ml-2">v{qrVersion}</span>
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="relative shrink-0 border-t border-zw-border-subtle">
        <div className="text-center px-6 py-2">
          <span className="text-[0.6rem] text-zw-text-tertiary/50">盛世天机 · 传承中华命理文化 · 仅供文化交流与研究</span>
        </div>
      </div>
    </div>
  );
}
