import { useEffect, useState, lazy, Suspense } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { QiPanPage } from '@/pages/QiPanPage';
import { loginGuest } from '@/shared/api/auth';
import { setOnUnauthorized } from '@/shared/api/client';
import { startOnlineHeartbeat } from '@/shared/api/online';
import { useAuthStore } from '@/shared/store/authStore';

// 路由懒加载
const MingPanPage = lazy(() => import('@/pages/MingPanPage').then((m) => ({ default: m.MingPanPage })));
const LiuYaoPage = lazy(() => import('@/pages/LiuYaoPage').then((m) => ({ default: m.LiuYaoPage })));
const MeiHuaPage = lazy(() => import('@/pages/MeiHuaPage').then((m) => ({ default: m.MeiHuaPage })));
const BaziPage = lazy(() => import('@/pages/BaziPage').then((m) => ({ default: m.BaziPage })));
const JiaquPage = lazy(() => import('@/pages/JiaquPage').then((m) => ({ default: m.JiaquPage })));
const HehunPage = lazy(() => import('@/pages/HehunPage').then((m) => ({ default: m.HehunPage })));

function PageLoader() {
  return (
    <div className="flex items-center justify-center h-full">
      <div className="text-sm text-zw-text-tertiary">加载中…</div>
    </div>
  );
}

function App() {
  const [loginError, setLoginError] = useState('');
  const setAuthReady = useAuthStore((s) => s.setAuthReady);

  // 启动时清空旧认证状态，然后执行游客登录
  useEffect(() => {
    localStorage.removeItem('zw_access_token');
    localStorage.removeItem('zw_user_id');
    localStorage.removeItem('zw_username');
    loginGuest()
      .then(() => {
        setAuthReady(true);
        startOnlineHeartbeat();
      })
      .catch((error) => {
        console.error('Guest login failed:', error);
        setAuthReady(true);
        setLoginError(error instanceof Error ? error.message : '未知错误');
      });
  }, []);

  // 401 自动重新登录
  useEffect(() => {
    setOnUnauthorized(() => {
      loginGuest().catch((error) => {
        console.error('Re-login failed:', error);
      });
    });
  }, []);

  return (
    <HashRouter>
      {loginError && (
        <div className="bg-zw-danger/20 text-zw-danger text-xs px-3 py-2 text-center fixed top-0 left-0 right-0 z-50">
          <span>{loginError}</span>
        </div>
      )}
      <ErrorBoundary>
        <Routes>
          <Route path="/" element={<AppShell />}>
            <Route index element={<QiPanPage />} />
            <Route path="ziwei" element={<QiPanPage />} />
            <Route path="ming-pan" element={<Suspense fallback={<PageLoader />}><MingPanPage /></Suspense>} />
            <Route path="liuyao" element={<Suspense fallback={<PageLoader />}><LiuYaoPage /></Suspense>} />
            <Route path="meihua" element={<Suspense fallback={<PageLoader />}><MeiHuaPage /></Suspense>} />
            <Route path="bazi" element={<Suspense fallback={<PageLoader />}><BaziPage /></Suspense>} />
            <Route path="hehun" element={<Suspense fallback={<PageLoader />}><HehunPage /></Suspense>} />
            <Route path="jiaqu" element={<Suspense fallback={<PageLoader />}><JiaquPage /></Suspense>} />
            <Route path="*" element={<div className="flex items-center justify-center h-full text-zw-text-tertiary">页面未找到</div>} />
          </Route>
        </Routes>
      </ErrorBoundary>
    </HashRouter>
  );
}

export default App;
