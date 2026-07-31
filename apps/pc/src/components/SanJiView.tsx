import { useState } from 'react';
import {
  TIANJI_MODULES,
  HEXAGRAMS,
  FENGSHUI_ENTRIES,
  TIANJI_EPISODES,
  TIANJI_QUOTES,
  TIANJI_STATS,
  RENJI_MODULES,
  ACU_EXPERIENCES,
  TRANS_NEEDLING,
  HANTANG_FORMULAS,
  CLASSIC_FORMULAS,
  RENJI_STATS,
  DIJI_MODULES,
  DIJI_STATS,
  NI_HAIXIA_BIO,
  SANJI_CATEGORIES,
} from '@/core/nihai';
import type { SanJiCategory, NiModule } from '@/core/nihai';

interface SanJiViewProps {
  category: SanJiCategory;
}

const CATEGORY_INFO: Record<
  SanJiCategory,
  { name: string; meaning: string; color: string; icon: string; subtitle: string }
> = {
  tianji: { name: '天纪', meaning: '上知天文', color: 'var(--zw-gold)', icon: '⊙', subtitle: '紫微·易经·堪舆·推命·面相·测字' },
  diji: { name: '地纪', meaning: '下知地理', color: '#6b8a5e', icon: '⊞', subtitle: '国家地理志 · 倪师未竟之业' },
  renji: { name: '人纪', meaning: '中知人事', color: '#8b6b9e', icon: '⊕', subtitle: '针灸·内经·本草·伤寒·金匮' },
};

function getModules(category: SanJiCategory): NiModule[] {
  if (category === 'tianji') return TIANJI_MODULES;
  if (category === 'renji') return RENJI_MODULES;
  return DIJI_MODULES;
}

function getStats(category: SanJiCategory): Record<string, string | number | string[]> {
  if (category === 'tianji') return TIANJI_STATS as unknown as Record<string, string | number | string[]>;
  if (category === 'renji') return RENJI_STATS as unknown as Record<string, string | number | string[]>;
  return DIJI_STATS as unknown as Record<string, string | number | string[]>;
}

function ModuleCard({ module, accent }: { module: NiModule; accent: string }) {
  const [expanded, setExpanded] = useState(false);
  const statusLabel = module.status === 'active' ? '已上线' : module.status === 'preview' ? '预览' : '即将开放';
  return (
    <div className="rounded-xl border border-zw-border bg-zw-bg-secondary overflow-hidden transition-all hover:border-zw-gold/30">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full text-left p-5 flex items-start gap-4"
      >
        <div
          className="flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center text-lg"
          style={{ background: `${accent}15`, color: accent }}
        >
          {module.icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-base font-semibold text-zw-text-primary tracking-wide">{module.name}</h3>
            <span
              className="text-[10px] px-1.5 py-0.5 rounded"
              style={{
                background: module.status === 'active' ? `${accent}20` : 'rgba(120,120,120,0.1)',
                color: module.status === 'active' ? accent : 'var(--zw-text-tertiary)',
              }}
            >
              {statusLabel}
            </span>
          </div>
          <div className="text-[11px] text-zw-text-tertiary mb-2">{module.subtitle}</div>
          <p className="text-xs text-zw-text-secondary leading-relaxed line-clamp-2">{module.description}</p>
        </div>
        <div className={`flex-shrink-0 text-zw-text-tertiary transition-transform ${expanded ? 'rotate-180' : ''}`}>
          ▾
        </div>
      </button>

      {expanded && (
        <div className="px-5 pb-5 space-y-4 border-t border-zw-border pt-4">
          {/* 详情段 */}
          {module.details.length > 0 && (
            <div className="space-y-2">
              {module.details.map((d, i) => (
                <p key={i} className="text-xs text-zw-text-secondary leading-relaxed">
                  {d}
                </p>
              ))}
            </div>
          )}

          {/* 元信息 */}
          <div className="flex flex-wrap gap-3 text-[11px] text-zw-text-tertiary">
            {module.school && (
              <span>
                学派：<span className="text-zw-text-secondary">{module.school}</span>
              </span>
            )}
            {module.lessons && (
              <span>
                课时：<span className="text-zw-text-secondary">{module.lessons}</span>
              </span>
            )}
          </div>

          {/* 章节 */}
          {module.chapters.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-semibold text-zw-gold tracking-wider">章节要点</div>
              {module.chapters.map((ch) => (
                <div key={ch.id} className="pl-3 border-l-2" style={{ borderColor: `${accent}40` }}>
                  <div className="text-xs font-medium text-zw-text-primary">{ch.title}</div>
                  {ch.subtitle && <div className="text-[11px] text-zw-text-tertiary mb-1">{ch.subtitle}</div>}
                  <div className="text-[11px] text-zw-text-secondary leading-relaxed mb-1">{ch.description}</div>
                  {ch.keyPoints.length > 0 && (
                    <ul className="text-[11px] text-zw-text-secondary space-y-0.5 mb-1">
                      {ch.keyPoints.map((p, i) => (
                        <li key={i}>· {p}</li>
                      ))}
                    </ul>
                  )}
                  {ch.quotes && ch.quotes.length > 0 && (
                    <div className="text-[11px] italic text-zw-gold/80">
                      「{ch.quotes.join('」「')}」
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* 关键词 */}
          {module.keywords.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {module.keywords.map((k) => (
                <span
                  key={k}
                  className="text-[10px] px-2 py-0.5 rounded-full bg-zw-bg-tertiary text-zw-text-tertiary"
                >
                  {k}
                </span>
              ))}
            </div>
          )}

          {/* 参考书目 */}
          {module.references.length > 0 && (
            <div className="text-[11px] text-zw-text-tertiary">
              参考：{module.references.join('、')}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function StatGrid({ stats, accent }: { stats: Record<string, string | number | string[]>; accent: string }) {
  const entries = Object.entries(stats);
  if (entries.length === 0) return null;
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {entries.map(([key, value]) => {
        const display = Array.isArray(value) ? value.join('、') : value;
        return (
          <div key={key} className="rounded-lg border border-zw-border bg-zw-bg-secondary p-3 text-center">
            <div className="text-lg font-bold" style={{ color: accent }}>
              {display}
            </div>
            <div className="text-[10px] text-zw-text-tertiary mt-0.5">{key}</div>
          </div>
        );
      })}
    </div>
  );
}

function TianJiExtras() {
  const [tab, setTab] = useState<'hexagrams' | 'fengshui' | 'episodes' | 'quotes'>('hexagrams');
  return (
    <div className="rounded-xl border border-zw-border bg-zw-bg-secondary overflow-hidden">
      <div className="flex border-b border-zw-border">
        {[
          { key: 'hexagrams', label: `易经64卦 (${HEXAGRAMS.length})` },
          { key: 'fengshui', label: `堪舆 (${FENGSHUI_ENTRIES.length})` },
          { key: 'episodes', label: `课程集数 (${TIANJI_EPISODES.length})` },
          { key: 'quotes', label: `倪师语录 (${TIANJI_QUOTES.length})` },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as typeof tab)}
            className={`flex-1 px-3 py-2.5 text-[11px] font-medium transition-colors ${
              tab === t.key
                ? 'bg-zw-gold/10 text-zw-gold border-b-2 border-zw-gold'
                : 'text-zw-text-tertiary hover:text-zw-text-secondary'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-4 max-h-[480px] overflow-y-auto">
        {tab === 'hexagrams' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {HEXAGRAMS.map((h) => (
              <div key={h.number} className="p-3 rounded-lg border border-zw-border bg-zw-bg-primary">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] text-zw-gold font-mono">#{h.number}</span>
                  <span className="text-sm font-semibold text-zw-text-primary">{h.name}</span>
                  <span className="text-[10px] text-zw-text-tertiary">{h.composition}</span>
                </div>
                <p className="text-[11px] text-zw-text-secondary leading-relaxed mb-1">{h.meaning}</p>
                <p className="text-[11px] text-zw-gold/80 italic">倪师：{h.niInterpretation}</p>
              </div>
            ))}
          </div>
        )}

        {tab === 'fengshui' && (
          <div className="space-y-2">
            {FENGSHUI_ENTRIES.map((f) => (
              <div key={f.id} className="p-3 rounded-lg border border-zw-border bg-zw-bg-primary">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-semibold text-zw-text-primary">{f.title}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-zw-bg-tertiary text-zw-text-tertiary">
                    {f.category === 'yangzhai' ? '阳宅' : f.category === 'yinzhai' ? '阴宅' : '理论'}
                  </span>
                </div>
                <p className="text-[11px] text-zw-text-secondary leading-relaxed mb-1">{f.description}</p>
                <ul className="text-[11px] text-zw-text-tertiary space-y-0.5">
                  {f.keyPoints.map((p, i) => (
                    <li key={i}>· {p}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        {tab === 'episodes' && (
          <div className="space-y-2">
            {TIANJI_EPISODES.map((e) => (
              <div key={e.dvd} className="p-3 rounded-lg border border-zw-border bg-zw-bg-primary">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] text-zw-gold font-mono">DVD {e.dvd}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <div className="text-zw-text-tertiary mb-0.5">前半段</div>
                    <div className="text-zw-text-secondary">{e.firstHalf}</div>
                  </div>
                  <div>
                    <div className="text-zw-text-tertiary mb-0.5">后半段</div>
                    <div className="text-zw-text-secondary">{e.secondHalf}</div>
                  </div>
                </div>
                {e.highlights.length > 0 && (
                  <div className="mt-2 text-[11px] text-zw-gold/80">亮点：{e.highlights.join('、')}</div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'quotes' && (
          <div className="space-y-2">
            {TIANJI_QUOTES.map((q, i) => (
              <blockquote
                key={i}
                className="p-3 rounded-lg border-l-2 border-zw-gold/40 bg-zw-gold/5 text-[12px] text-zw-text-secondary italic leading-relaxed"
              >
                「{q.text}」
                <div className="mt-1 text-[10px] text-zw-gold/70 not-italic">— {q.topic}</div>
              </blockquote>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function RenJiExtras() {
  const [tab, setTab] = useState<'acu' | 'trans' | 'hantang' | 'classic'>('acu');
  return (
    <div className="rounded-xl border border-zw-border bg-zw-bg-secondary overflow-hidden">
      <div className="flex border-b border-zw-border">
        {[
          { key: 'acu', label: `针灸经验 (${ACU_EXPERIENCES.length})` },
          { key: 'trans', label: `透穴法 (${TRANS_NEEDLING.length})` },
          { key: 'hantang', label: `汉唐方 (${HANTANG_FORMULAS.length})` },
          { key: 'classic', label: `经典经方 (${CLASSIC_FORMULAS.length})` },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as typeof tab)}
            className={`flex-1 px-3 py-2.5 text-[11px] font-medium transition-colors ${
              tab === t.key
                ? 'bg-zw-gold/10 text-zw-gold border-b-2 border-zw-gold'
                : 'text-zw-text-tertiary hover:text-zw-text-secondary'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-4 max-h-[480px] overflow-y-auto">
        {tab === 'acu' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {ACU_EXPERIENCES.map((a) => (
              <div key={a.id} className="p-3 rounded-lg border border-zw-border bg-zw-bg-primary">
                <div className="text-[10px] text-zw-text-tertiary mb-0.5">{a.category}</div>
                <div className="text-xs font-medium text-zw-text-primary mb-1">{a.condition}</div>
                <div className="text-[11px] text-zw-gold">{a.acupoints}</div>
                {a.note && <div className="text-[10px] text-zw-text-tertiary mt-1">{a.note}</div>}
              </div>
            ))}
          </div>
        )}

        {tab === 'trans' && (
          <div className="space-y-2">
            {TRANS_NEEDLING.map((t) => (
              <div key={t.id} className="p-3 rounded-lg border border-zw-border bg-zw-bg-primary">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-semibold text-zw-text-primary">{t.combo}</span>
                  <span className="text-[10px] text-zw-text-tertiary">{t.source}</span>
                </div>
                <div className="text-[11px] text-zw-text-secondary">{t.indication}</div>
                {t.supporting && <div className="text-[10px] text-zw-gold/80 mt-1">配穴：{t.supporting}</div>}
              </div>
            ))}
          </div>
        )}

        {tab === 'hantang' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {HANTANG_FORMULAS.map((f) => (
              <div key={f.id} className="p-3 rounded-lg border border-zw-border bg-zw-bg-primary">
                <div className="text-xs font-semibold text-zw-text-primary mb-0.5">{f.name}</div>
                <div className="text-[11px] text-zw-text-secondary mb-1">{f.indication}</div>
                {f.theory && <div className="text-[10px] text-zw-gold/80">{f.theory}</div>}
                {f.ingredients && <div className="text-[10px] text-zw-text-tertiary mt-1">{f.ingredients}</div>}
              </div>
            ))}
          </div>
        )}

        {tab === 'classic' && (
          <div className="space-y-2">
            {CLASSIC_FORMULAS.map((f) => (
              <div key={f.id} className="p-3 rounded-lg border border-zw-border bg-zw-bg-primary">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-semibold text-zw-text-primary">{f.name}</span>
                  <span className="text-[10px] text-zw-text-tertiary">{f.source}</span>
                </div>
                <div className="text-[11px] text-zw-text-secondary mb-1">{f.indication}</div>
                <div className="text-[10px] text-zw-gold/80">组成：{f.composition}</div>
                {f.niUsage && <div className="text-[10px] text-zw-text-tertiary mt-1">倪师：{f.niUsage}</div>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function SanJiView({ category }: SanJiViewProps) {
  const info = CATEGORY_INFO[category];
  const modules = getModules(category);
  const stats = getStats(category);
  const sanjiInfo = NI_HAIXIA_BIO.sanJi[category];

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div
        className="text-center px-6 py-10 rounded-xl border bg-zw-bg-secondary"
        style={{ borderColor: `${info.color}30` }}
      >
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="h-px w-12" style={{ background: `linear-gradient(to right, transparent, ${info.color}66)` }} />
          <span className="text-2xl" style={{ color: info.color }}>
            {info.icon}
          </span>
          <div className="h-px w-12" style={{ background: `linear-gradient(to left, transparent, ${info.color}66)` }} />
        </div>
        <h1 className="text-2xl md:text-3xl font-bold text-zw-text-primary tracking-[0.15em] mb-2">
          倪海厦 · {info.name}
        </h1>
        <div className="text-sm mb-3" style={{ color: info.color }}>
          {info.meaning}
        </div>
        <p className="text-xs text-zw-text-secondary max-w-xl mx-auto leading-relaxed">{info.subtitle}</p>
      </div>

      {/* 三纪导航 */}
      <div className="flex justify-center gap-2">
        {SANJI_CATEGORIES.map((c) => (
          <a
            key={c.key}
            href={`#/${c.href}`}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all ${
              c.key === category
                ? 'text-zw-text-primary border'
                : 'text-zw-text-tertiary hover:text-zw-text-secondary border border-transparent'
            }`}
            style={
              c.key === category
                ? { background: `${c.color}15`, borderColor: `${c.color}40` }
                : undefined
            }
          >
            <span className="mr-1" style={{ color: c.color }}>
              {c.icon}
            </span>
            {c.name}
          </a>
        ))}
      </div>

      {/* 统计 */}
      <StatGrid stats={stats} accent={info.color} />

      {/* 体系简介 */}
      <div className="p-5 rounded-xl border border-zw-border bg-zw-bg-secondary">
        <div className="text-[11px] font-semibold tracking-wider mb-3" style={{ color: info.color }}>
          体系简介
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {sanjiInfo &&
            Object.entries(sanjiInfo).map(([key, value]) => (
              <div key={key}>
                <span className="text-zw-text-tertiary">{key}：</span>
                <span className="text-zw-text-secondary">{String(value)}</span>
              </div>
            ))}
        </div>
      </div>

      {/* 模块列表 */}
      <div className="space-y-3">
        <div className="text-[11px] font-semibold tracking-wider text-zw-text-tertiary px-1">
          课程模块（{modules.length}）
        </div>
        {modules.map((m) => (
          <ModuleCard key={m.id} module={m} accent={info.color} />
        ))}
      </div>

      {/* 分类专属内容 */}
      {category === 'tianji' && <TianJiExtras />}
      {category === 'renji' && <RenJiExtras />}

      {category === 'diji' && (
        <div className="p-5 rounded-xl border border-zw-border bg-zw-gold/5 text-center">
          <div className="text-[11px] text-zw-gold font-semibold tracking-[0.15em] mb-2">关于地纪</div>
          <p className="text-xs text-zw-text-secondary leading-relaxed max-w-xl mx-auto">
            地纪为倪师未竟之业，原计划 60 岁后著述，2012 年辞世时未能完成。
            <br />
            现存内容由天纪课程中的堪舆学部分及后人整理遗稿构成，本库持续整理中。
          </p>
        </div>
      )}

      {/* 底部倪师简介 */}
      <div className="p-5 rounded-xl border border-zw-border bg-zw-bg-secondary">
        <div className="text-[11px] font-semibold tracking-wider mb-3 text-zw-gold">
          倪海厦先生
        </div>
        <div className="text-xs text-zw-text-secondary leading-relaxed space-y-2">
          <p>
            <span className="text-zw-text-tertiary">生卒：</span>
            {NI_HAIXIA_BIO.birth} — {NI_HAIXIA_BIO.death}（享年 59 岁）
          </p>
          <p>
            <span className="text-zw-text-tertiary">籍贯：</span>
            {NI_HAIXIA_BIO.birthPlace}，祖籍{NI_HAIXIA_BIO.ancestry}
          </p>
          <p>
            <span className="text-zw-text-tertiary">身份：</span>
            {NI_HAIXIA_BIO.title}
          </p>
          <p className="pt-2 border-t border-zw-border mt-2">
            {NI_HAIXIA_BIO.corePhilosophy[0]}
            <br />
            {NI_HAIXIA_BIO.corePhilosophy[1]}
          </p>
        </div>
      </div>
    </div>
  );
}
