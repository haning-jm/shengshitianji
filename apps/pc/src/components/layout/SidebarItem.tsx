import { Link, useLocation } from 'react-router-dom';
import type { LucideIcon } from './icons';

interface SidebarItemProps {
  to: string;
  icon: LucideIcon;
  label: string;
  collapsed: boolean;
  /** 额外匹配的路径（如紫微斗数同时匹配 / 和 /ming-pan） */
  activePaths?: string[];
}

export function SidebarItem({ to, icon: Icon, label, collapsed, activePaths }: SidebarItemProps) {
  const { pathname } = useLocation();
  const isActive = activePaths ? activePaths.includes(pathname) : pathname === to;

  return (
    <Link
      to={to}
      className={[
        'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
        isActive
          ? 'bg-zw-gold/10 text-zw-gold font-medium'
          : 'text-zw-text-secondary hover:bg-zw-bg-tertiary hover:text-zw-text-primary',
        collapsed ? 'justify-center' : '',
      ].join(' ')}
      title={label}
    >
      <Icon className="w-5 h-5 flex-shrink-0" />
      {!collapsed && <span className="truncate">{label}</span>}
    </Link>
  );
}
