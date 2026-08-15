import { useState, useEffect, useCallback, useRef, Suspense, lazy, type ComponentType } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { MobileTopNav, MobileBottomNav } from './MobileNav';
import { IS_NATIVE_PHONE, FORCE_MOBILE } from '@/shared/utils/viewport';
import { ROUTES, FUNCTION_PATHS } from '@/shared/constants/routes';
import { LayoutContext } from '@/shared/hooks/useIsMobileLayout';
import {
  THEME_KEY,
  THEME_ORDER,
  THEME_LABELS,
  isValidTheme,
  type ThemeType,
} from '@/shared/types/theme';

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
  [ROUTES.home]:                { componentId: 'qipan',           Component: QiPanPage },
  [ROUTES.ziwei]:           { componentId: 'qipan',           Component: QiPanPage },
  [ROUTES.mingPan]:        { componentId: 'mingpan',         Component: MingPanPage },
  [ROUTES.liuyao]:          { componentId: 'liuyao',          Component: LiuYaoPage },
  [ROUTES.meihua]:          { componentId: 'meihua',          Component: MeiHuaPage },
  [ROUTES.bazi]:            { componentId: 'bazi',            Component: BaZiPage },
  [ROUTES.jiaqu]:           { componentId: 'jiaqu',           Component: JiaQuPage },
  [ROUTES.hehun]:           { componentId: 'hehun',           Component: HehunPage },
  [ROUTES.download]:        { componentId: 'download',        Component: DownloadPage },
  [ROUTES.about]:           { componentId: 'about',           Component: AboutPage },
  [ROUTES.mine]:            { componentId: 'mine',            Component: MinePage },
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
  const isMobileHome = currentPath === ROUTES.home && isMobile;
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
            // inert 阻止非激活面板内的元素保持焦点，避免 Chrome 的 aria-hidden 焦点冲突警告
            inert={!isActive}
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

export { THEME_LABELS };
export type { ThemeType } from '@/shared/types/theme';

/** 全局等比缩放基准宽：内容区按此宽度排版，再整体 zoom 缩放。
 *  该值取"1280 屏（侧边栏展开）内容区约 1076px"附近，使常见窗口 zoom≈1，不突兀。
 *  上限 3.2：4K（内容区约 3600px）下 zoom 触顶后视觉宽约 3520，仅两侧留约 60px 边距，
 *  避免"左栏离导航栏太远"；1920 及以下不触顶，按 宽/1100 恰好填满。 */
const GLOBAL_ZOOM_BASE = 1100;
const GLOBAL_ZOOM_MIN = 0.55;
const GLOBAL_ZOOM_MAX = 3.2;

/**
 * PC/网页端全局缩放容器：内容区固定基准宽排版，zoom 随容器宽度变化，
 * 表单 / 聊天区 / 工具栏 / 盘面等所有组件随窗口统一等比缩放（窗口越大内容越大）。
 * 盘面组件内部各自的 zoom 基于固定布局宽计算，恰好让盘面填满左栏，再经本层整体放大，
 * 两者不叠加、自动协调。手机端（IS_NATIVE_PHONE）不缩放，保持原布局。
 */
function ZoomableContent({ isMobile, children }: { isMobile: boolean; children: React.ReactNode }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    if (isMobile) return;
    const wrap = wrapRef.current;
    if (!wrap) return;
    const compute = () => {
      const w = wrap.clientWidth;
      if (!w) return;
      const f = Math.min(Math.max(w / GLOBAL_ZOOM_BASE, GLOBAL_ZOOM_MIN), GLOBAL_ZOOM_MAX);
      setZoom(Number(f.toFixed(3)));
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [isMobile]);

  if (isMobile) return <>{children}</>;

  return (
    <div ref={wrapRef} className="w-full h-full flex overflow-x-auto">
      {/* mx-auto：视觉居中；内容布局宽超过容器（极窄窗口）时 margin 归零，保证左侧可滚动到。
          height = (视口高 - 滚动区上下padding 24px) ÷ zoom：视觉上恰好占满一屏（随分辨率适配），
          左右栏等高、解读面板等高，内容超高时由外层滚动区滚动。
          --app-zoom：暴露当前缩放值，供子级按"视口高/zoom"换算布局高度。 */}
      <div
        className="mx-auto"
        style={{
          width: GLOBAL_ZOOM_BASE,
          height: 'calc((100vh - 24px) / var(--app-zoom))',
          zoom,
          '--app-zoom': String(zoom),
        } as React.CSSProperties}
      >
        {children}
      </div>
    </div>
  );
}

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
            <ZoomableContent isMobile={isMobile}>
              <KeepAliveOutlet isMobile={isMobile} />
            </ZoomableContent>
          </div>
          {isMobile && <MobileBottomNav />}
        </main>
      </div>
    </LayoutContext.Provider>
  );
}
