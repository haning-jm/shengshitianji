import { useState, useRef, useCallback, useEffect } from 'react';

interface PickerProps {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export function Picker({ value, onChange, options, placeholder, disabled, className }: PickerProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number; width: number } | null>(null);

  const selectedLabel = options.find((o) => o.value === value)?.label ?? placeholder ?? '';

  const close = useCallback(() => {
    setOpen(false);
    setPos(null);
  }, []);

  const handleOpen = useCallback(() => {
    if (disabled || options.length === 0) return;
    if (open) { close(); return; }
    const btn = buttonRef.current;
    if (btn) {
      const rect = btn.getBoundingClientRect();
      const below = window.innerHeight - rect.bottom;
      const panelH = Math.min(options.length * 32, 260);
      setPos({
        left: rect.left,
        top: below < panelH && rect.top > panelH ? rect.top - panelH - 4 : rect.bottom + 4,
        width: rect.width,
      });
    }
    // 初始化 activeIndex 为当前选中项
    const idx = options.findIndex(o => o.value === value);
    setActiveIndex(idx >= 0 ? idx : 0);
    setOpen(true);
  }, [disabled, open, close, options, value]);

  // 打开期间监听 scroll/resize，关闭面板让用户重新点开（避免位置错位）
  // 忽略下拉面板自身的滚动，仅外部滚动时关闭
  useEffect(() => {
    if (!open) return;
    const handleLayoutChange = (e: Event) => {
      const target = e.target as Node;
      if (panelRef.current && (panelRef.current === target || panelRef.current.contains(target))) return;
      close();
    };
    window.addEventListener('scroll', handleLayoutChange, true);
    window.addEventListener('resize', handleLayoutChange);
    return () => {
      window.removeEventListener('scroll', handleLayoutChange, true);
      window.removeEventListener('resize', handleLayoutChange);
    };
  }, [open, close]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleOpen();
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex(i => Math.min(i + 1, options.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(i => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const opt = options[activeIndex];
      if (opt) {
        onChange(opt.value);
        close();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  };

  const listboxId = `picker-listbox-${placeholder ?? ''}`;

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        onClick={handleOpen}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        className={[
          'w-full rounded border border-zw-border bg-zw-bg-elevated text-left transition-colors',
          'focus:outline-none focus:border-zw-border-focus',
          disabled ? 'opacity-50 cursor-not-allowed' : '',
          className ?? '',
        ].join(' ')}
        style={{
          padding: '4px 6px', fontSize: '0.6875rem',
          lineHeight: '1.4',
          color: value ? 'var(--zw-text-primary)' : 'var(--zw-text-tertiary)',
          userSelect: 'none',
          WebkitUserSelect: 'none',
        }}
      >
        <span className="block truncate pr-3">{selectedLabel}</span>
        <span
          className="absolute right-1.5 top-1/2 -translate-y-1/2 text-zw-text-tertiary text-[0.6875rem] pointer-events-none"
          style={{ transform: open ? 'translateY(-50%) rotate(180deg)' : 'translateY(-50%)' }}
        >
          ▾
        </span>
      </button>

      {open && pos && (
        <>
          {/* 遮罩层：点击关闭，但忽略 touchmove/wheel */}
          <div
            onClick={close}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 99998,
              background: 'transparent',
            }}
          />
          {/* 下拉面板：overscroll-contain 阻止滚动穿透 */}
          <div
            ref={panelRef}
            id={listboxId}
            role="listbox"
            tabIndex={-1}
            style={{
              position: 'fixed',
              left: pos.left,
              top: pos.top,
              minWidth: pos.width,
              maxHeight: 260,
              zIndex: 99999,
              overscrollBehavior: 'contain',
              WebkitOverflowScrolling: 'touch',
            }}
            className="overflow-y-auto rounded border border-zw-border bg-zw-bg-elevated shadow-xl"
          >
            {options.map((opt, i) => (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={opt.value === value}
                onClick={(e) => {
                  e.stopPropagation();
                  onChange(opt.value);
                  close();
                }}
                onMouseEnter={() => setActiveIndex(i)}
                className={[
                  'w-full text-left block transition-colors',
                  opt.value === value
                    ? 'bg-zw-accent/10 text-zw-accent'
                    : i === activeIndex
                      ? 'bg-zw-bg-secondary text-zw-text-primary'
                      : 'text-zw-text-primary hover:bg-zw-bg-secondary',
                ].join(' ')}
                style={{ padding: '7px 10px', fontSize: '0.6875rem', lineHeight: '1.5' }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
