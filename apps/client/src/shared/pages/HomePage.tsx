import { Link } from 'react-router-dom';
import {
  SparklesIcon,
  BagIcon,
  HexagonIcon,
  CompassIcon,
  HeartIcon,
  MergeIcon,
} from '@/shared/components/layout/icons';
import { ROUTES } from '@/shared/constants/routes';

const FEATURES = [
  { to: ROUTES.ziwei, icon: SparklesIcon, name: '紫微斗数', desc: '十二宫排盘 · 三方四正 · 大限流年' },
  { to: ROUTES.liuyao, icon: BagIcon, name: '六爻纳甲', desc: '摇卦起卦 · 六亲六神 · 变卦详解' },
  { to: ROUTES.meihua, icon: HexagonIcon, name: '梅花易数', desc: '时间起卦 · 体用生克 · 卦象解读' },
  { to: ROUTES.bazi, icon: CompassIcon, name: '子平八字', desc: '四柱排盘 · 十神格局 · 大运流年' },
  { to: ROUTES.hehun, icon: MergeIcon, name: '八字合婚', desc: '双方八字 · 婚配分析 · 专业报告' },
  { to: ROUTES.jiaqu, icon: HeartIcon, name: '嫁娶择日', desc: '良辰吉日 · 干支宜忌 · 择日详批' },
];

export function HomePage() {
  return (
    <div className="min-h-full flex flex-col items-center px-4 py-8">
      <div className="text-center mb-6">
        <h1 className="text-2xl font-bold text-zw-gold">盛世天机</h1>
        <p className="text-xs text-zw-text-tertiary mt-2">
          集紫微斗数、八字命理、六爻占卜、梅花易数、八字合婚、嫁娶择日于一体的传统文化命理工具
        </p>
      </div>
      <div className="w-full grid grid-cols-2 gap-3">
        {FEATURES.map((f) => {
          const Icon = f.icon;
          return (
            <Link
              key={f.to}
              to={f.to}
              className="flex flex-col items-center text-center gap-2 p-4 rounded-xl border border-zw-border bg-zw-bg-secondary hover:border-zw-gold/40 transition-colors"
            >
              <Icon className="w-8 h-8 text-zw-gold" />
              <div>
                <div className="text-sm font-semibold text-zw-text-primary">{f.name}</div>
                <div className="text-[0.625rem] text-zw-text-tertiary mt-1 leading-relaxed">{f.desc}</div>
              </div>
            </Link>
          );
        })}
      </div>
      <p className="text-[0.625rem] text-zw-text-tertiary mt-8">v{__APP_VERSION__}</p>
    </div>
  );
}
