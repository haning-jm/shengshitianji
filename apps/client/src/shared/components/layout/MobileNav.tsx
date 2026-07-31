import { NavLink, useLocation } from 'react-router-dom';
import {
  SparklesIcon,
  BagIcon,
  HexagonIcon,
  CompassIcon,
  HeartIcon,
  MergeIcon,
  HomeIcon,
  InfoIcon,
  UserIcon,
} from './icons';

/** 顶部 6 个功能 Tab（顺序：紫微/六爻/梅花/八字/合婚/择日） */
const TOP_TABS = [
  { to: '/ziwei', label: '紫微', icon: SparklesIcon },
  { to: '/liuyao', label: '六爻', icon: BagIcon },
  { to: '/meihua', label: '梅花', icon: HexagonIcon },
  { to: '/bazi', label: '八字', icon: CompassIcon },
  { to: '/hehun', label: '合婚', icon: MergeIcon },
  { to: '/jiaqu', label: '择日', icon: HeartIcon },
];

/** 顶部 6 功能页路径顺序（用于左右滑动切页，AppShell 会引用） */
export const FUNCTION_PATHS = TOP_TABS.map((t) => t.to);

/** 底部 3 个通用 Tab */
const BOTTOM_TABS = [
  { to: '/', label: '首页', icon: HomeIcon },
  { to: '/about', label: '关于', icon: InfoIcon },
  { to: '/mine', label: '我的', icon: UserIcon },
];

export function MobileTopNav() {
  const { pathname } = useLocation();
  const isZiweiPath = pathname === '/ziwei' || pathname === '/ming-pan';
  return (
    <header className="shrink-0 bg-zw-bg-secondary border-b border-zw-border sticky top-0 z-40">
      <nav className="flex items-stretch h-10 px-1">
        {TOP_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = tab.to === '/ziwei' ? isZiweiPath : pathname === tab.to;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={`flex-1 h-full flex items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                active
                  ? 'text-zw-gold border-b-2 border-zw-gold'
                  : 'text-zw-text-secondary hover:text-zw-text-primary'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </NavLink>
          );
        })}
      </nav>
    </header>
  );
}

export function MobileBottomNav() {
  return (
    <nav
      className="shrink-0 flex items-stretch bg-zw-bg-secondary border-t border-zw-border"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {BOTTOM_TABS.map((tab) => {
        const Icon = tab.icon;
        return (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.to === '/'}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] transition-colors ${
                isActive ? 'text-zw-gold' : 'text-zw-text-secondary hover:text-zw-text-primary'
              }`
            }
          >
            <Icon className="w-5 h-5" />
            {tab.label}
          </NavLink>
        );
      })}
    </nav>
  );
}
