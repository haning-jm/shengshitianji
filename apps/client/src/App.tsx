import { useCallback, useEffect, useState } from 'react';
import { HashRouter } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { AppShell } from '@/shared/components/layout/AppShell';
import { loginGuest } from '@/shared/api/auth';
import { setOnUnauthorized } from '@/shared/api/client';
import { startOnlineHeartbeat, startGuestHeartbeat } from '@/shared/api/online';
import { logger } from '@/shared/utils/logger';
import { getAppVersion, type AppVersionInfo } from '@/shared/api/update';
import { AppUpdate, type DownloadProgress } from '@/shared/native/appUpdate';
import { UpdateModal } from '@/shared/components/UpdateModal';

// 原生平台（Android 打包后运行）；Web 端返回 false
const isNative = Capacitor.isNativePlatform();

function App() {
  const [loginError, setLoginError] = useState('');
  const [updateInfo, setUpdateInfo] = useState<AppVersionInfo | null>(null);
  const [updating, setUpdating] = useState(false);
  const [updateProgress, setUpdateProgress] = useState<DownloadProgress | null>(null);
  const [updateError, setUpdateError] = useState('');

  // 全局禁用右键菜单（防止文字长按弹出搜索/复制等系统菜单）
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => e.preventDefault();
    document.addEventListener('contextmenu', handleContextMenu);
    return () => document.removeEventListener('contextmenu', handleContextMenu);
  }, []);

  // 启动时心跳上报：
  // - 原生端（Android/PC）：游客登录领取免费次数并上报在线（有 token，按用户记录）
  // - 网页端：不创建游客用户（不分配 id），仅匿名访客心跳记录访问/在线
  useEffect(() => {
    if (isNative) {
      localStorage.removeItem('zw_access_token');
      localStorage.removeItem('zw_user_id');
      localStorage.removeItem('zw_username');
      loginGuest()
        .then(() => startOnlineHeartbeat())
        .catch((error) => {
          console.error('Guest login failed:', error);
          setLoginError(error instanceof Error ? error.message : '未知错误');
        });
    } else {
      startGuestHeartbeat();
    }
  }, []);

  useEffect(() => {
    if (!isNative) return;
    setOnUnauthorized(() => {
      loginGuest().catch((error) => {
        console.error('Re-login failed:', error);
      });
    });
  }, []);

  // 原生端（Android）启动时自动检查版本更新；Web 端跳过
  useEffect(() => {
    if (!isNative) return;
    let disposed = false;
    const checkUpdate = async () => {
      try {
        const info = await getAppVersion();
        const appInfo = await CapacitorApp.getInfo();
        const currentBuild = parseInt(appInfo.build, 10);
        if (!isNaN(currentBuild) && info.versionCode > currentBuild) {
          if (!disposed) setUpdateInfo(info);
        }
      } catch (error) {
        console.error('Check update failed:', error);
      }
    };
    checkUpdate();
    return () => {
      disposed = true;
    };
  }, []);

  // 下载进度监听（仅在存在更新时挂载）
  useEffect(() => {
    if (!updateInfo) {
      setUpdateProgress(null);
      return;
    }
    let listener: Awaited<ReturnType<typeof AppUpdate.addListener>> | undefined;
    AppUpdate.addListener('downloadProgress', (progress) => {
      setUpdateProgress(progress);
    }).then((l) => {
      listener = l;
    });
    return () => {
      listener?.remove();
    };
  }, [updateInfo]);

  const formatUpdateError = (msg: string): string => {
    if (msg.includes('安装未知应用权限')) {
      return '更新需要"安装未知应用"权限，请在系统设置中允许后重试';
    }
    if (msg.includes('下载地址')) {
      return '更新地址无效，请联系管理员检查版本配置';
    }
    if (msg.includes('下载失败') || msg.includes('错误码')) {
      return '更新包下载失败，请检查网络后重试';
    }
    if (msg.includes('Activity 不可用') || msg.includes('not implemented')) {
      return '更新组件未就绪，请重启应用后重试';
    }
    return '更新失败：' + msg;
  };

  const handleUpdate = useCallback(async () => {
    if (!updateInfo || updating) return;
    setUpdating(true);
    setUpdateProgress(null);
    setUpdateError('');
    try {
      const result = await AppUpdate.installUpdate({ url: updateInfo.downloadUrl });
      if (result.success) {
        logger.warn('已开始下载更新，下载完成后将自动跳转安装');
      } else {
        // 更新失败时显示错误给用户，避免用户反复点击"立即更新"却无反馈
        setUpdateError(formatUpdateError(result.message || '未知错误'));
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : '未知错误';
      console.error('Install update error:', error);
      setUpdateError(formatUpdateError(msg));
    } finally {
      setUpdating(false);
    }
  }, [updateInfo, updating]);

  const handleCloseUpdate = useCallback(() => {
    setUpdateInfo(null);
    setUpdateProgress(null);
    setUpdateError('');
  }, []);

  return (
    <HashRouter>
      {loginError && (
        <div className="bg-zw-danger/20 text-zw-danger text-xs px-3 py-2 text-center fixed top-0 left-0 right-0 z-50 app-error-banner pointer-events-none">
          <span>{loginError}</span>
        </div>
      )}
      {updateInfo && (
        <UpdateModal
          info={updateInfo}
          onUpdate={handleUpdate}
          onClose={handleCloseUpdate}
          installing={updating}
          progress={updateProgress}
          error={updateError}
        />
      )}
      <AppShell />
    </HashRouter>
  );
}

export default App;
