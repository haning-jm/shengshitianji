import type { Star } from '../core/ziwei/types';
import { STAR_DB } from '../core/ziwei/db-analysis';
import { MINOR_STARS_DB } from '../core/ziwei/minor-star-db';

interface StarWikiProps {
  star: Star | null;
}

// P3-3修复：定义主星和辅星的数据结构类型
// DESIGN1修复：字段命名与 STAR_BASE.role / MinorStarBase.category 保持一致
interface MajorStarData {
  role: string;
  element: string;
  traits: string;
  niHaixia: string;
  classical: string;
  career: string;
  relationship: string;
  wealth: string;
  health: string;
}

interface MinorStarData {
  category: string;
  element: string;
  yinYang: string;
  traits: string;
  niHaixia: string;
}

// P3-3修复：整合 STAR_DB 和 MINOR_STARS_DB，丰富星曜百科内容
const STAR_DESC: Record<string, string> = {
  文昌: '文星，主功名、学识、考试。喜入命迁财官。',
  文曲: '艺星，主才艺、口才、桃花。喜与文昌同会。',
  左辅: '辅星，主助力、忠厚、协调。喜会紫微。',
  右弼: '辅星，主助力、机敏、人缘。喜会紫微。',
  天魁: '贵星，主天乙贵人、提携、机遇。',
  天钺: '贵星，主夜贵人、暗助、声誉。',
  禄存: '财星，主积蓄、稳定、食禄。忌入墓库或逢煞冲破。',
  擎羊: '煞星，主刑伤、冲动、竞争。庙旺可化煞为权。',
  陀罗: '煞星，主拖延、暗滞、是非。',
  火星: '煞星，主突发、急躁、开创。',
  铃星: '煞星，主暗疾、机谋、变动。',
  地空: '空星，主空虚、精神、破耗。',
  地劫: '空星，主破耗、变动、不聚财。',
};

export function StarWiki({ star }: StarWikiProps) {
  if (!star) {
    return <p className="text-sm text-zw-text-tertiary">点击左侧星曜查看百科。</p>;
  }

  const typeLabel: Record<string, string> = {
    major: '主星',
    minor: '辅星',
    lucky: '吉星',
    sha: '煞星',
  };

  // P3-3修复：优先使用 STAR_DB 和 MINOR_STARS_DB 的详细数据
  const majorDb = STAR_DB[star.name] as MajorStarData | undefined;
  const minorDb = MINOR_STARS_DB[star.name] as MinorStarData | undefined;
  const fallbackDesc = STAR_DESC[star.name] || `${star.name}是紫微斗数星曜之一。`;

  return (
    <div className="space-y-3 text-sm">
      <div className="flex items-center gap-2">
        <h3 className="text-base font-bold text-zw-text-primary">{star.name}</h3>
        <span className="px-2 py-0.5 rounded-full text-[10px] border border-zw-border bg-zw-bg-tertiary text-zw-text-secondary">
          {typeLabel[star.type] ?? star.type}
        </span>
        {star.brightness && (
          <span className="px-2 py-0.5 rounded-full text-[10px] border border-zw-gold/40 bg-zw-gold/10 text-zw-gold">
            {star.brightness === 'miao' || star.brightness === 'wang' ? '庙旺' : star.brightness === 'buli' || star.brightness === 'xian' ? '落陷' : '平稳'}
          </span>
        )}
      </div>

      {majorDb ? (
        <div className="space-y-2">
          <p className="text-zw-text-secondary leading-relaxed">
            <span className="text-zw-gold">{majorDb.role}</span>（{majorDb.element}）：{majorDb.traits}
          </p>
          <p className="text-zw-text-secondary leading-relaxed">{majorDb.niHaixia}</p>
          {majorDb.classical && (
            <p className="text-xs text-zw-text-tertiary italic">{majorDb.classical}</p>
          )}
          <div className="grid grid-cols-1 gap-1.5 text-xs">
            <div><span className="text-zw-gold">事业：</span>{majorDb.career}</div>
            <div><span className="text-zw-gold">感情：</span>{majorDb.relationship}</div>
            <div><span className="text-zw-gold">财富：</span>{majorDb.wealth}</div>
            <div><span className="text-zw-gold">健康：</span>{majorDb.health}</div>
          </div>
        </div>
      ) : minorDb ? (
        <div className="space-y-2">
          <p className="text-zw-text-secondary leading-relaxed">
            <span className="text-zw-gold">{minorDb.category}</span>（{minorDb.element}/{minorDb.yinYang}）：{minorDb.traits}
          </p>
          <p className="text-zw-text-secondary leading-relaxed">{minorDb.niHaixia}</p>
        </div>
      ) : (
        <p className="text-zw-text-secondary leading-relaxed">{fallbackDesc}</p>
      )}

      {star.siHua && (
        <div className="text-xs text-zw-text-secondary">
          <span className="text-zw-gold">四化：</span>化{star.siHua}
        </div>
      )}
    </div>
  );
}
