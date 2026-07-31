import { NavLink } from 'react-router-dom';
import type { ComponentType, SVGProps } from 'react';

interface SidebarItemProps {
  to: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
  collapsed: boolean;
  activePaths?: string[];
}

export function SidebarItem({ to, icon: Icon, label, collapsed }: SidebarItemProps) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `flex items-center gap-3 px-2.5 py-2 rounded-md text-sm transition-colors ${
          isActive
            ? 'bg-zw-accent/15 text-zw-accent font-medium'
            : 'text-zw-text-secondary hover:bg-zw-bg-tertiary hover:text-zw-text-primary'
        } ${collapsed ? 'justify-center' : ''}`
      }
      title={collapsed ? label : undefined}
    >
      <Icon className="w-5 h-5 shrink-0" />
      {!collapsed && <span className="truncate">{label}</span>}
    </NavLink>
  );
}