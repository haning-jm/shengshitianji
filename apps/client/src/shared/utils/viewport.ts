import { Capacitor } from '@capacitor/core';

// 原生端高密度设备（手机，dpr >= 2）强制使用移动布局，
// 避免部分设备 WebView 视口异常（innerWidth 被报告为桌面宽度）时误显示 PC 布局
export const IS_NATIVE_PHONE =
  typeof Capacitor !== 'undefined' &&
  Capacitor.isNativePlatform() &&
  (window.devicePixelRatio || 1) >= 2;

/** 开发调试：URL 参数 ?mobile=1 强制手机布局（浏览器验证用） */
export const FORCE_MOBILE = (() => {
  try {
    return new URLSearchParams(window.location.search).get('mobile') === '1';
  } catch { return false; }
})();

/** 判断当前是否为手机端布局（原生手机 或 视口宽度 < 769px 或 URL 参数强制） */
export function isMobileViewport(): boolean {
  return IS_NATIVE_PHONE || FORCE_MOBILE || window.innerWidth < 769;
}
