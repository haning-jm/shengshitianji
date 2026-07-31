import type { MatchedSentence } from '@/core/classics/structured';

interface MatchedSentencesProps {
  sentences: MatchedSentence[];
}

export function MatchedSentences({ sentences }: MatchedSentencesProps) {
  if (sentences.length === 0) return null;

  return (
    <div className="rounded-md border border-zw-gold/30 bg-zw-gold/5 p-2">
      <h4 className="text-xs font-semibold text-zw-gold mb-1">古籍断语</h4>
      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
        {sentences.map((s, i) => (
          <div key={i} className="text-xs text-zw-text-primary leading-relaxed">
            <span className="text-zw-gold">{s.risk ? '⚠️ ' : '• '}</span>
            {s.text}
            <span className="text-[10px] text-zw-text-tertiary ml-1">
              —《{s.sourceTitle}》
            </span>
            <span className="text-[10px] text-zw-text-tertiary ml-1">
              ({s.matchedBy === 'rule' ? '规则匹配' : '关键词匹配'})
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
