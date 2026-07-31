import {
  SparklesIcon,
  BagIcon,
  HexagonIcon,
  CompassIcon,
  HeartIcon,
  MergeIcon,
  PanelLeftIcon,
} from './icons';
import { NavLink } from 'react-router-dom';
import { useChartStore } from '@/store/chartStore';
import { useTheme } from '@/contexts/ThemeContext';
import { THEME_LABELS } from '@/contexts/ThemeContext';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const hasChart = useChartStore((s) => !!s.chart);
  const ziweiTo = hasChart ? '/ming-pan' : '/';
  const { theme, cycleTheme } = useTheme();

  const mainItems = [
    { to: ziweiTo, icon: SparklesIcon, label: '紫微斗数' },
    { to: '/liuyao', icon: BagIcon, label: '六爻纳甲' },
    { to: '/meihua', icon: HexagonIcon, label: '梅花易数' },
    { to: '/bazi', icon: CompassIcon, label: '子平八字' },
    { to: '/hehun', icon: MergeIcon, label: '八字合婚' },
    { to: '/jiaqu', icon: HeartIcon, label: '嫁娶择日' },
  ];

  return (
    <aside
      className={`flex flex-col border-r border-zw-border bg-zw-bg-secondary transition-all duration-200 ${
        collapsed ? 'w-16' : 'w-56'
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
          title={collapsed ? '展开侧边栏' : '收起侧边栏'}
          className="p-1.5 rounded-md text-zw-text-secondary hover:bg-zw-bg-tertiary hover:text-zw-text-primary transition-colors"
        >
          <PanelLeftIcon className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-2 space-y-1">
        {mainItems.map((item) => (
          <NavLink
            key={item.label}
            to={item.to}
            className={({ isActive }) =>
              [
                'flex items-center gap-3 px-2.5 py-2 rounded-md text-sm transition-colors',
                isActive
                  ? 'bg-zw-accent/15 text-zw-accent font-medium'
                  : 'text-zw-text-secondary hover:bg-zw-bg-tertiary hover:text-zw-text-primary',
                collapsed ? 'justify-center' : '',
              ].join(' ')
            }
            title={item.label}
          >
            <item.icon className="w-5 h-5 shrink-0" />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        ))}

        {/* 主题切换 */}
        <div className="my-2 border-t border-zw-border" />
        <button
          onClick={cycleTheme}
          title={`当前：${THEME_LABELS[theme]}（点击切换）`}
          className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-md text-sm transition-colors text-zw-text-secondary hover:bg-zw-bg-tertiary hover:text-zw-text-primary ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          {!collapsed && <span>{THEME_LABELS[theme]}</span>}
        </button>
      </nav>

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
