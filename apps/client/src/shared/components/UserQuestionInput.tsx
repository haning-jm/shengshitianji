interface UserQuestionInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  onSubmit?: () => void;
  disabled?: boolean;
  submitLabel?: string;
}

const MAX_LENGTH = 120;

export function UserQuestionInput({
  value,
  onChange,
  placeholder = '可输入想问之事，如事业、婚姻、财运等；留空则通用解读',
  onSubmit,
  disabled,
  submitLabel = '发送',
}: UserQuestionInputProps) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSubmit?.();
    }
  };

  const canSubmit = !disabled;

  return (
    <div className="space-y-1 shrink-0">
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value.slice(0, MAX_LENGTH))}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        disabled={disabled}
        rows={2}
        className="w-full resize-none bg-zw-bg-primary border border-zw-border rounded p-2 text-xs text-zw-text-primary placeholder:text-zw-text-tertiary leading-relaxed focus:outline-none focus:border-zw-border-focus disabled:opacity-60"
      />
      <div className="flex items-center justify-between">
        <span className=" text-[0.6875rem] text-zw-text-tertiary">
          {value.length}/{MAX_LENGTH}
        </span>
        <button
          type="button"
          onClick={() => onSubmit?.()}
          disabled={!canSubmit}
          className="px-3 py-1 rounded bg-zw-accent text-zw-text-inverse text-xs font-medium active:scale-[0.98] transition-transform disabled:opacity-40 disabled:active:scale-100"
        >
          {submitLabel}
        </button>
      </div>
    </div>
  );
}
