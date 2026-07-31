/**
 * 平台检测：Tauri 桌面端 / Capacitor 原生端（Android）/ 纯 Web
 * 三端共享同一份源码，通过运行时检测区分平台能力。
 */

export type PlatformKind = 'desktop' | 'android' | 'web';

/** 是否运行在 Tauri 桌面端（WebView 内嵌） */
export function isTauri(): boolean {
  try {
    return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
  } catch {
    return false;
  }
}

/** 是否运行在 Capacitor 原生端（Android APK） */
export function isNative(): boolean {
  try {
    const w = window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } };
    return typeof w.Capacitor?.isNativePlatform === 'function' && w.Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

/** 当前所在平台 */
export function getPlatform(): PlatformKind {
  if (isTauri()) return 'desktop';
  if (isNative()) return 'android';
  return 'web';
}
