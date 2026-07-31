import { Capacitor } from '@capacitor/core';

// 原生端高密度设备（手机，dpr >= 2）强制使用移动布局，
// 避免部分设备 WebView 视口异常（innerWidth 被报告为桌面宽度）时误显示 PC 布局
export const IS_NATIVE_PHONE =
  typeof Capacitor !== 'undefined' &&
  Capacitor.isNativePlatform() &&
  (window.devicePixelRatio || 1) >= 2;

/** 判断当前是否为手机端布局（原生手机 或 视口宽度 < 769px） */
export function isMobileViewport(): boolean {
  return IS_NATIVE_PHONE || window.innerWidth < 769;
}
