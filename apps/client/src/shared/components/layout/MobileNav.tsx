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
import { ROUTES } from '@/shared/constants/routes';

/** 顶部 6 个功能 Tab（顺序：紫微/六爻/梅花/八字/合婚/择日） */
const TOP_TABS = [
  { to: ROUTES.ziwei, label: '紫微', icon: SparklesIcon },
  { to: ROUTES.liuyao, label: '六爻', icon: BagIcon },
  { to: ROUTES.meihua, label: '梅花', icon: HexagonIcon },
  { to: ROUTES.bazi, label: '八字', icon: CompassIcon },
  { to: ROUTES.hehun, label: '合婚', icon: MergeIcon },
  { to: ROUTES.jiaqu, label: '择日', icon: HeartIcon },
];

/** 底部 3 个通用 Tab */
const BOTTOM_TABS = [
  { to: ROUTES.home, label: '首页', icon: HomeIcon },
  { to: ROUTES.about, label: '关于', icon: InfoIcon },
  { to: ROUTES.mine, label: '我的', icon: UserIcon },
];

export function MobileTopNav() {
  const { pathname } = useLocation();
  const isZiweiPath = pathname === ROUTES.ziwei || pathname === ROUTES.mingPan;
  return (
    <header className="shrink-0 bg-zw-bg-secondary border-b border-zw-border sticky top-0 z-40">
      <nav className="flex items-stretch h-10 px-1">
        {TOP_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = tab.to === ROUTES.ziwei ? isZiweiPath : pathname === tab.to;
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
            end={tab.to === ROUTES.home}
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
