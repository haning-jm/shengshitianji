/** 全局主题类型与常量（供 AppShell 与 Sidebar 等共享，避免布局组件反向依赖） */

export type ThemeType = 'dark' | 'rice-paper' | 'celadon' | 'jade' | 'vermilion';

export const THEME_KEY = 'ziwei-theme';

export const THEME_LABELS: Record<ThemeType, string> = {
  dark: '暗色',
  'rice-paper': '宣纸素笺',
  celadon: '青瓷雅韵',
  jade: '玉色琼华',
  vermilion: '朱砂墨韵',
};

export const THEME_ORDER: ThemeType[] = ['dark', 'rice-paper', 'celadon', 'jade', 'vermilion'];

export const isValidTheme = (v: string): v is ThemeType => THEME_ORDER.includes(v as ThemeType);
