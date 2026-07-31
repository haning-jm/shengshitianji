type AppPage = 'ziwei' | 'liuyao' | 'meihua' | 'bazi' | 'jiaqu' | 'hehun';

interface NavItem {
  id: AppPage;
  label: string;
}

const navItems: NavItem[] = [
  { id: 'ziwei', label: '紫微斗数' },
  { id: 'liuyao', label: '六爻纳甲' },
  { id: 'meihua', label: '梅花易数' },
  { id: 'bazi', label: '子平八字' },
  { id: 'jiaqu', label: '嫁娶择日' },
  { id: 'hehun', label: '八字合婚' },
];

interface TopNavProps {
  current: AppPage;
  onChange: (page: AppPage) => void;
}

export function TopNav({ current, onChange }: TopNavProps) {
  return (
    <header className="bg-zw-bg-secondary border-b border-zw-border sticky top-0 z-50">
      <nav className="flex items-center h-10 md:h-12 px-1 md:px-2 max-w-4xl mx-auto">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onChange(item.id)}
            className={`flex-1 h-full text-[0.6875rem] md:text-sm font-medium transition-colors whitespace-nowrap ${
              current === item.id
                ? 'text-zw-accent border-b-2 border-zw-accent'
                : 'text-zw-text-secondary hover:text-zw-text-primary'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </header>
  );
}