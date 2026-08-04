import { createContext, useContext } from 'react';

/**
 * 布局上下文：提供当前是否移动端布局，供工具栏等组件区分舒展/紧凑样式。
 * PC 桌面端（Tauri）始终 false，固定桌面布局。
 */
export const LayoutContext = createContext(false);

/** 读取当前是否为移动端布局（Android 原生端） */
export function useIsMobileLayout(): boolean {
  return useContext(LayoutContext);
}
