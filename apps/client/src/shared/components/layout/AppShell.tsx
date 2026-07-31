import { useState, useEffect, useCallback, useRef, Suspense, lazy, type ComponentType } from 'react';
import { useLocation } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { Sidebar } from './Sidebar';

// 原生端高密度设备（手机，dpr >= 2）强制使用移动布局，
// 避免部分设备 WebView 视口异常（innerWidth 被报告为桌面宽度）时误显示 PC 布局
const IS_NATIVE_PHONE =
  typeof Capacitor !== 'undefined' &&
  Capacitor.isNativePlatform() &&
  (window.devicePixelRatio || 1) >= 2;

// 首页必须立即加载
import { QiPanPage } from '@/ziwei/pages/QiPanPage';
// 其余页面懒加载
const MingPanPage = lazy(() => import('@/ziwei/pages/MingPanPage').then(m => ({ default: m.MingPanPage })));
const LiuYaoPage = lazy(() => import('@/liuyao/pages/LiuYaoPage').then(m => ({ default: m.LiuYaoPage })));
const MeiHuaPage = lazy(() => import('@/meihua/pages/MeiHuaPage').then(m => ({ default: m.MeiHuaPage })));
const BaZiPage = lazy(() => import('@/bazi/pages/BaZiPage').then(m => ({ default: m.BaZiPage })));
const JiaQuPage = lazy(() => import('@/jiaqu/pages/JiaQuPage').then(m => ({ default: m.JiaQuPage })));
const HehunPage = lazy(() => import('@/hehun/pages/HehunPage').then(m => ({ default: m.HehunPage })));
const DownloadPage = lazy(() => import('@/shared/components/DownloadPage').then(m => ({ default: m.DownloadPage })));
const MinePage = lazy(() => import('@/shared/pages/MinePage').then(m => ({ default: m.MinePage })));
/** 路径 -> 页面组件（用 componentId 去重，同一组件不同路径共享实例） */
const PAGE_MAP: Record<string, { componentId: string; Component: ComponentType }> = {
  '/':                { componentId: 'qipan',           Component: QiPanPage },
  '/ziwei':           { componentId: 'qipan',           Component: QiPanPage },
  '/ming-pan':        { componentId: 'mingpan',         Component: MingPanPage },
  '/liuyao':          { componentId: 'liuyao',          Component: LiuYaoPage },
  '/meihua':          { componentId: 'meihua',          Component: MeiHuaPage },
  '/bazi':            { componentId: 'bazi',            Component: BaZiPage },
  '/jiaqu':           { componentId: 'jiaqu',           Component: JiaQuPage },
  '/hehun':           { componentId: 'hehun',           Component: HehunPage },
  '/download':        { componentId: 'download',        Component: DownloadPage },
  '/mine':            { componentId: 'mine',            Component: MinePage },
};

function LazyFallback() {
  return <div className="h-40 flex items-center justify-center text-zw-text-tertiary text-sm">加载中…</div>;
}

/**
 * KeepAlive 内容区：所有访问过的页面保持挂载，仅通过 display 切换可见性。
 * 这样切换导航再返回时，AI 解读、表单输入等状态全部保留。
 */
function KeepAliveOutlet() {
  const location = useLocation();
  const currentPath = location.pathname;
  // 用 componentId 去重，避免同一组件多个路径产生多实例
  const visitedIdsRef = useRef<Set<string>>(new Set());
  const [, forceUpdate] = useState(0);

  const config = PAGE_MAP[currentPath];
  const currentId = config?.componentId;

  // 首次或路径变化时，将当前 componentId 加入已访问集合
  useEffect(() => {
    if (currentId && !visitedIdsRef.current.has(currentId)) {
      visitedIdsRef.current.add(currentId);
      forceUpdate(n => n + 1);
    }
  }, [currentId]);

  // 构建已访问的去重列表
  const visitedIds = Array.from(visitedIdsRef.current);

  // 当前路径不在 PAGE_MAP 中，显示 404
  if (!currentId) {
    return <div className="text-center text-zw-text-secondary mt-20">页面未找到</div>;
  }

  return (
    <>
      {visitedIds.map(id => {
        const entry = Object.values(PAGE_MAP).find(e => e.componentId === id);
        if (!entry) return null;
        const { Component } = entry;
        const isActive = id === currentId;
        return (
          <div
            key={id}
            style={{ display: isActive ? 'contents' : 'none' }}
            aria-hidden={!isActive}
          >
            <Suspense fallback={<LazyFallback />}>
              <Component />
            </Suspense>
          </div>
        );
      })}
    </>
  );
}

const THEME_KEY = 'ziwei-theme';

export type ThemeType = 'dark' | 'rice-paper' | 'celadon' | 'jade' | 'vermilion';

export const THEME_LABELS: Record<ThemeType, string> = {
  dark: '暗色',
  'rice-paper': '宣纸素笺',
  celadon: '青瓷雅韵',
  jade: '玉色琼华',
  vermilion: '朱砂墨韵',
};

const THEME_ORDER: ThemeType[] = ['dark', 'rice-paper', 'celadon', 'jade', 'vermilion'];

const isValidTheme = (v: string): v is ThemeType => THEME_ORDER.includes(v as ThemeType);

export function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(IS_NATIVE_PHONE || window.innerWidth < 769);
  const [theme, setTheme] = useState<ThemeType>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return saved && isValidTheme(saved) ? saved : 'dark';
    } catch { return 'dark'; }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* ignore */ }
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((t) => {
      const idx = THEME_ORDER.indexOf(t);
      return THEME_ORDER[(idx + 1) % THEME_ORDER.length];
    });
  }, []);

  useEffect(() => {
    const handleResize = () => {
      const mobile = IS_NATIVE_PHONE || window.innerWidth < 769;
      setIsMobile(mobile);
      if (!mobile) {
        setMobileOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleToggle = useCallback(() => {
    if (isMobile) {
      setMobileOpen((v) => !v);
    } else {
      setCollapsed((v) => !v);
    }
  }, [isMobile]);

  const handleCloseMobile = useCallback(() => {
    setMobileOpen(false);
  }, []);

  return (
    <div className="h-screen w-full flex overflow-hidden bg-zw-bg-primary text-zw-text-primary">
      {/* 桌面端侧边栏 */}
      <div className="sidebar-desktop h-full">
        <Sidebar collapsed={collapsed} onToggle={handleToggle} isMobile={false} theme={theme} onToggleTheme={handleToggleTheme} />
      </div>

      {/* 移动端侧边栏覆盖层 */}
      {isMobile && (
        <>
          <div
            className={`sidebar-overlay ${mobileOpen ? 'open' : ''}`}
            onClick={handleCloseMobile}
          />
          <div
            className={`fixed top-0 left-0 z-50 h-full transition-transform duration-300 ${
              mobileOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
          >
            <Sidebar collapsed={false} onToggle={handleCloseMobile} isMobile={true} theme={theme} onToggleTheme={handleToggleTheme} />
          </div>
        </>
      )}

      <main className="flex-1 flex flex-col relative overflow-hidden min-w-0">
        {/* 移动端汉堡菜单按钮 */}
        {isMobile && (
          <div className="flex items-center h-10 px-2 border-b border-zw-border bg-zw-bg-secondary shrink-0">
            <button
              onClick={handleToggle}
              className="p-1.5 rounded-md text-zw-text-secondary hover:bg-zw-bg-tertiary hover:text-zw-text-primary transition-colors"
              aria-label="打开菜单"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <span className="ml-2 text-sm font-semibold text-zw-gold">盛世天机</span>
          </div>
        )}
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar p-3 app-shell-main">
          <KeepAliveOutlet />
        </div>
      </main>
    </div>
  );
}