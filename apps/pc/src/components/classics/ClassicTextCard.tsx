import type { ClassicText, MatchedSentence } from '@/core/classics/structured';

interface ClassicTextCardProps {
  title: string;
  classic?: ClassicText;
  highlights?: MatchedSentence[];
}

export function ClassicTextCard({ title, classic, highlights }: ClassicTextCardProps) {
  if (!classic) return null;
  const highlightTexts = new Set(highlights?.map((h) => h.text) ?? []);

  return (
    <div className="rounded-md border border-zw-border bg-zw-bg-secondary p-2">
      <h4 className="text-xs font-semibold text-zw-gold mb-1">
        {title} · {classic.title}
      </h4>
      <div className="text-xs text-zw-text-secondary leading-relaxed space-y-1 max-h-48 overflow-y-auto pr-1">
        {classic.sentences.map((s, i) => (
          <p
            key={i}
            className={
              highlightTexts.has(s.text)
                ? 'bg-zw-gold/15 px-1 rounded'
                : ''
            }
          >
            {s.text}
          </p>
        ))}
      </div>
    </div>
  );
}
