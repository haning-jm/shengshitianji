import { memo } from 'react';

interface AiContentProps {
  text: string;
  streaming?: boolean;
  className?: string;
}

export const AiContent = memo(function AiContent({ text, streaming, className = '' }: AiContentProps) {
  const lines = text.split('\n');
  return (
    <div className={`space-y-0.5 whitespace-pre-line ${className}`}>
      {lines.map((line, i) => {
        const stableKey = `${i}-${line.length > 0 ? line[0] : 'empty'}`;

        if (line.trim() === '') return <div key={stableKey} className="h-1" />;

        // ## 标题
        const headerMatch = line.match(/^#{1,4}\s*(?:\d+\.\s*)?\*?(.+?)\*?$/);
        if (headerMatch && line.match(/^#{1,4}\s/)) {
          return (
            <div key={stableKey} className="pt-3 pb-0.5 first:pt-0">
              <span className="text-sm font-bold text-zw-gold">
                【{headerMatch[1].replace(/\*\*/g, '')}】
              </span>
            </div>
          );
        }

        // **【...】** 或 纯【...】 段落标题
        const boldSectionMatch = line.match(/^\*\*【(.+?)】\*\*$/);
        const plainSectionMatch = line.match(/^【(.+?)】$/);
        if (boldSectionMatch || plainSectionMatch) {
          const title = (boldSectionMatch || plainSectionMatch)![1];
          return (
            <div key={stableKey} className="pt-3 pb-0.5 first:pt-0">
              <span className="text-sm font-semibold tracking-wide text-zw-gold">
                【{title}】
              </span>
            </div>
          );
        }

        // 行首带【...】的标题（如：【吉凶直断】此为断语...）
        const inlineSectionMatch = line.match(/^【(.+?)】/);
        if (inlineSectionMatch) {
          const title = inlineSectionMatch[1];
          const rest = line.slice(inlineSectionMatch[0].length);
          return (
            <div key={stableKey} className="pt-2 pb-0.5 first:pt-0">
              <span className="text-sm font-semibold text-zw-gold">【{title}】</span>
              {rest && <span className="text-xs text-zw-text-secondary">{rest}</span>}
            </div>
          );
        }

        // 行首以 - 或数字序号开头的列表项
        const listMatch = line.match(/^(\s*[-•]\s*|\s*\d+[\.\、]\s*)(.+)/);
        if (listMatch) {
          return (
            <div key={stableKey} className="text-xs leading-relaxed text-zw-text-secondary pl-2">
              <span className="text-zw-text-tertiary">{listMatch[1]}</span>
              {listMatch[2]}
            </div>
          );
        }

        const parts = line.split(/\*\*(.+?)\*\*/);
        return (
          <div key={stableKey} className="text-xs leading-relaxed text-zw-text-secondary">
            {parts.map((part, j) => {
              if (j % 2 === 0) return part;
              const isSectionTitle = part.startsWith('【') && part.endsWith('】');
              return (
                <strong
                  key={j}
                  className={
                    isSectionTitle
                      ? 'font-semibold text-zw-gold'
                      : 'font-medium text-zw-gold'
                  }
                >
                  {part}
                </strong>
              );
            })}
          </div>
        );
      })}
      {streaming && (
        <span className="inline-block w-1.5 h-3 ml-0.5 animate-pulse rounded-sm align-middle bg-zw-gold/60" />
      )}
    </div>
  );
});
