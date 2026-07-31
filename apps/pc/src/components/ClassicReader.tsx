import { useMemo, useState } from 'react';
import { ALL_BOOKS, searchClassics, type Book, type Chapter } from '@/core/classics';

export function ClassicReader() {
  const [selectedBook, setSelectedBook] = useState<Book>(ALL_BOOKS[0]);
  const [selectedChapter, setSelectedChapter] = useState<Chapter>(ALL_BOOKS[0].chapters[0]);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [hits, setHits] = useState<ReturnType<typeof searchClassics>>([]);

  const selectBook = (book: Book) => {
    setSelectedBook(book);
    setSelectedChapter(book.chapters[0]);
    setSearching(false);
    setHits([]);
    setQuery('');
  };

  const handleSearch = () => {
    if (!query.trim()) {
      setSearching(false);
      setHits([]);
      return;
    }
    setSearching(true);
    setHits(searchClassics(query));
  };

  const totalParagraphs = useMemo(
    () => selectedBook.chapters.reduce((sum, c) => sum + c.paragraphs.length, 0),
    [selectedBook]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 h-[calc(100%-180px)] min-h-[400px]">
      {/* 书目侧栏 */}
      <div className="lg:col-span-1 rounded-xl border border-zw-border bg-zw-bg-secondary p-4 overflow-auto">
        <h3 className="text-sm font-semibold text-zw-text-primary mb-3">已收录古籍</h3>
        <div className="space-y-2">
          {ALL_BOOKS.map((book) => (
            <button
              key={book.slug}
              onClick={() => selectBook(book)}
              className={`w-full text-left p-3 rounded-lg border text-sm transition-colors ${
                selectedBook.slug === book.slug
                  ? 'border-zw-accent bg-zw-accent/10 text-zw-text-primary'
                  : 'border-zw-border bg-zw-bg-primary text-zw-text-secondary hover:border-zw-border-focus'
              }`}
            >
              <div className="font-medium">{book.title}</div>
              <div className="text-xs text-zw-text-tertiary mt-1">
                {book.dynasty} · {book.author}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 主阅读区 */}
      <div className="lg:col-span-3 flex flex-col rounded-xl border border-zw-border bg-zw-bg-secondary overflow-hidden">
        {/* 顶部工具栏 */}
        <div className="p-4 border-b border-zw-border space-y-3">
          <div>
            <h2 className="text-lg font-semibold text-zw-text-primary">{selectedBook.title}</h2>
            <p className="text-xs text-zw-text-tertiary">
              {selectedBook.dynasty} · {selectedBook.author} · {totalParagraphs} 段 · {selectedBook.wordCount} 字
            </p>
          </div>
          <p className="text-sm text-zw-text-secondary">{selectedBook.intro}</p>
          <div className="flex gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="全文检索..."
              className="flex-1 min-w-0 px-3 py-1.5 rounded-lg border border-zw-border bg-zw-bg-primary text-sm text-zw-text-primary focus:outline-none focus:ring-2 focus:ring-zw-ring"
            />
            <button
              onClick={handleSearch}
              className="px-4 py-1.5 rounded-lg bg-zw-accent text-zw-accent-text text-sm hover:bg-zw-accent-hover transition-colors"
            >
              搜索
            </button>
          </div>
        </div>

        {/* 章节标签 */}
        {!searching && (
          <div className="flex gap-2 px-4 pt-3 overflow-x-auto">
            {selectedBook.chapters.map((chapter) => (
              <button
                key={chapter.title}
                onClick={() => setSelectedChapter(chapter)}
                className={`shrink-0 px-3 py-1 rounded-full text-xs border transition-colors ${
                  selectedChapter.title === chapter.title
                    ? 'border-zw-accent bg-zw-accent/10 text-zw-accent'
                    : 'border-zw-border text-zw-text-secondary hover:border-zw-border-focus'
                }`}
              >
                {chapter.title}
              </button>
            ))}
          </div>
        )}

        {/* 内容区 */}
        <div className="flex-1 overflow-auto p-4 space-y-4">
          {searching ? (
            hits.length === 0 ? (
              <p className="text-center text-zw-text-secondary py-10">未找到匹配内容</p>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-zw-text-tertiary">共 {hits.length} 条结果</p>
                {hits.map((hit, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-lg border border-zw-border bg-zw-bg-primary hover:border-zw-border-focus transition-colors"
                  >
                    <div className="text-xs text-zw-text-tertiary mb-1">
                      {hit.bookTitle} · {hit.chapterTitle}
                    </div>
                    <p
                      className="text-sm text-zw-text-secondary leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: hit.snippet }}
                    />
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="space-y-4">
              {selectedChapter.subtitle && (
                <p className="text-sm text-zw-text-secondary italic">{selectedChapter.subtitle}</p>
              )}
              {selectedChapter.paragraphs.map((p) => (
                <div key={p.id} className="space-y-1">
                  <p className="text-sm text-zw-text-primary leading-loose">{p.text}</p>
                  {p.translation && (
                    <p className="text-xs text-zw-text-tertiary pl-4 border-l-2 border-zw-border">
                      {p.translation}
                    </p>
                  )}
                  {p.niNote && (
                    <p className="text-xs text-zw-accent pl-4 border-l-2 border-zw-accent">
                      倪师注：{p.niNote}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
