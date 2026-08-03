import { Capacitor } from '@capacitor/core';
import { isTauri } from '@/shared/platform/platform';

// 原生端高密度设备（手机，dpr >= 2）强制使用移动布局，
// 避免部分设备 WebView 视口异常（innerWidth 被报告为桌面宽度）时误显示 PC 布局
export const IS_NATIVE_PHONE =
  typeof Capacitor !== 'undefined' &&
  Capacitor.isNativePlatform() &&
  (window.devicePixelRatio || 1) >= 2;

// Tauri 桌面端（PC）始终使用桌面布局，不响应窗口大小变化
export const IS_DESKTOP_APP = isTauri();

/** 开发调试：URL 参数 ?mobile=1 强制手机布局（浏览器验证用） */
export const FORCE_MOBILE = (() => {
  try {
    return new URLSearchParams(window.location.search).get('mobile') === '1';
  } catch { return false; }
})();

/** 判断当前是否为手机端布局。
 *  仅原生手机端（Android APK）使用移动布局；
 *  PC桌面端（Tauri）与网页端固定桌面布局，不随窗口大小变化。
 *  FORCE_MOBILE 仅供开发调试（?mobile=1）强制移动布局。 */
export function isMobileViewport(): boolean {
  return IS_NATIVE_PHONE || FORCE_MOBILE;
}
