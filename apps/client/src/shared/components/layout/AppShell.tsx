import { useState, useEffect, useCallback, useRef, Suspense, lazy, createContext, useContext, type ComponentType } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { MobileTopNav, MobileBottomNav, FUNCTION_PATHS } from './MobileNav';
import { IS_NATIVE_PHONE, FORCE_MOBILE } from '@/shared/utils/viewport';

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
const HomePage = lazy(() => import('@/shared/pages/HomePage').then(m => ({ default: m.HomePage })));
const AboutPage = lazy(() => import('@/shared/pages/AboutPage').then(m => ({ default: m.AboutPage })));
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
  '/about':           { componentId: 'about',           Component: AboutPage },
  '/mine':            { componentId: 'mine',            Component: MinePage },
};

/** 手机端首页（功能入口页）视图，不在 PAGE_MAP 中，单独注册 */
const HOME_VIEW: { componentId: string; Component: ComponentType } = { componentId: 'home', Component: HomePage };

function LazyFallback() {
  return <div className="h-40 flex items-center justify-center text-zw-text-tertiary text-sm">加载中…</div>;
}

/**
 * KeepAlive 内容区：所有访问过的页面保持挂载，仅通过 display 切换可见性。
 * 这样切换导航再返回时，AI 解读、表单输入等状态全部保留。
 */
function KeepAliveOutlet({ isMobile }: { isMobile: boolean }) {
  const location = useLocation();
  const currentPath = location.pathname;
  // 用 componentId 去重，避免同一组件多个路径产生多实例
  const visitedIdsRef = useRef<Set<string>>(new Set());
  const [, forceUpdate] = useState(0);

  // 手机端 '/' 显示功能入口首页；桌面端 '/' 保持排盘页
  const isMobileHome = currentPath === '/' && isMobile;
  const config = isMobileHome ? HOME_VIEW : PAGE_MAP[currentPath];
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
        const entry =
          Object.values(PAGE_MAP).find(e => e.componentId === id) ??
          (id === HOME_VIEW.componentId ? HOME_VIEW : undefined);
        if (!entry) return null;
        const { Component } = entry;
        const isActive = id === currentId;
        return (
          <div
            key={id}
            style={{ display: isActive ? 'block' : 'none', height: isActive && !isMobile ? '100%' : undefined, minHeight: isActive && isMobile ? '100%' : undefined }}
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

/** 布局上下文：提供当前是否移动端布局，供工具栏等组件区分舒展/紧凑样式。
 *  PC桌面端（Tauri）始终 false，固定桌面布局。 */
const LayoutContext = createContext(false);
export const useIsMobileLayout = () => useContext(LayoutContext);

export function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  const [isMobile] = useState(IS_NATIVE_PHONE || FORCE_MOBILE);
  const [theme, setTheme] = useState<ThemeType>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return saved && isValidTheme(saved) ? saved : 'dark';
    } catch { return 'dark'; }
  });
  const location = useLocation();
  const navigate = useNavigate();
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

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

  const handleToggle = useCallback(() => {
    setCollapsed((v) => !v);
  }, []);

  // 手机端左右滑动在顶部 6 个功能页之间切换
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, []);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy)) return;
    const idx = FUNCTION_PATHS.indexOf(location.pathname);
    if (idx < 0) return;
    if (dx < 0 && idx < FUNCTION_PATHS.length - 1) navigate(FUNCTION_PATHS[idx + 1]);
    else if (dx > 0 && idx > 0) navigate(FUNCTION_PATHS[idx - 1]);
  }, [location.pathname, navigate]);

  return (
    <LayoutContext.Provider value={isMobile}>
      <div className="h-screen w-full flex overflow-hidden bg-zw-bg-primary text-zw-text-primary">
        {/* 桌面端侧边栏 */}
        <div className="sidebar-desktop h-full">
          <Sidebar collapsed={collapsed} onToggle={handleToggle} isMobile={false} theme={theme} onToggleTheme={handleToggleTheme} />
        </div>

        <main
          className="flex-1 flex flex-col relative overflow-hidden min-w-0"
          onTouchStart={isMobile ? handleTouchStart : undefined}
          onTouchEnd={isMobile ? handleTouchEnd : undefined}
        >
          {isMobile && <MobileTopNav />}
          <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar p-3 app-shell-main">
            <KeepAliveOutlet isMobile={isMobile} />
          </div>
          {isMobile && <MobileBottomNav />}
        </main>
      </div>
    </LayoutContext.Provider>
  );
}
