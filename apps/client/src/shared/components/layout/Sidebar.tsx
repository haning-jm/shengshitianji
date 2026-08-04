import {
  SparklesIcon,
  BagIcon,
  HexagonIcon,
  CompassIcon,
  HeartIcon,
  MergeIcon,
  PanelLeftIcon,
  CloseIcon,
  DownloadIcon,
} from './icons';
import { SidebarItem } from './SidebarItem';

import type { ThemeType } from '@/shared/types/theme';
import { THEME_LABELS } from '@/shared/types/theme';
import { ROUTES } from '@/shared/constants/routes';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  isMobile: boolean;
  theme: ThemeType;
  onToggleTheme: () => void;
}

export function Sidebar({ collapsed, onToggle, isMobile, theme, onToggleTheme }: SidebarProps) {
  const navItems = [
    { to: ROUTES.mingPan, icon: SparklesIcon, label: '紫微斗数' },
    { to: ROUTES.liuyao, icon: BagIcon, label: '六爻纳甲' },
    { to: ROUTES.meihua, icon: HexagonIcon, label: '梅花易数' },
    { to: ROUTES.bazi, icon: CompassIcon, label: '子平八字' },
    { to: ROUTES.hehun, icon: MergeIcon, label: '八字合婚' },
    { to: ROUTES.jiaqu, icon: HeartIcon, label: '嫁娶择日' },
  ];

  return (
    <aside
      className={`flex flex-col border-r border-zw-border bg-zw-bg-secondary transition-all duration-200 ${
        collapsed ? 'w-16' : 'w-[11.25rem]'
      }`}
    >
      <div className="h-14 flex items-center justify-between px-4 border-b border-zw-border">
        {!collapsed && (
          <span className="text-sm font-semibold text-zw-text-primary truncate">
            盛世天机
          </span>
        )}
        <button
          onClick={onToggle}
          title={isMobile ? '关闭菜单' : collapsed ? '展开侧边栏' : '收起侧边栏'}
          className="p-1.5 rounded-md text-zw-text-secondary hover:bg-zw-bg-tertiary hover:text-zw-text-primary transition-colors"
        >
          {isMobile ? (
            <CloseIcon className="w-5 h-5" />
          ) : (
            <PanelLeftIcon className="w-5 h-5" />
          )}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-2 space-y-1">
        {navItems.map((item) => (
          <SidebarItem
            key={item.label}
            to={item.to}
            icon={item.icon}
            label={item.label}
            collapsed={collapsed}
          />
        ))}

        {/* 分隔线 */}
        <div className="my-2 border-t border-zw-border" />

        {/* 客户端下载 */}
        <SidebarItem
          to={ROUTES.download}
          icon={DownloadIcon}
          label="客户端下载"
          collapsed={collapsed}
        />

        {/* 主题设置 */}
        <button
          onClick={onToggleTheme}
          title={`当前：${THEME_LABELS[theme]}（点击切换）`}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors text-zw-text-secondary hover:bg-zw-bg-tertiary hover:text-zw-text-primary ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          {!collapsed && <span>{THEME_LABELS[theme]}</span>}
        </button>
      </nav>

      {/* 版本信息 */}
      <div className="border-t border-zw-border px-3 py-2">
        {!collapsed ? (
          <div className="text-center">
            <p className="text-xs font-medium text-zw-gold">盛世天机</p>
            <p className="text-[0.625rem] text-zw-text-tertiary mt-0.5">v{__APP_VERSION__}</p>
          </div>
        ) : (
          <p className="text-center text-[0.625rem] text-zw-gold">天机</p>
        )}
      </div>
    </aside>
  );
}
