import { FormEvent, KeyboardEvent, useEffect, useRef } from 'react';
import { ArrowUp, Loader2 } from 'lucide-react';

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (message: string) => void;
  isLoading: boolean;
  focusTrigger?: string | number;
}

export function ChatInput({
  value,
  onChange,
  onSubmit,
  isLoading,
  focusTrigger,
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const canSend = value.trim().length > 0 && !isLoading;

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(el.scrollHeight, 168);
    el.style.height = `${nextHeight}px`;
  }, [value]);

  useEffect(() => {
    if (!isLoading) {
      textareaRef.current?.focus();
    }
  }, [focusTrigger, isLoading]);

  const handleSubmit = (e?: FormEvent) => {
    e?.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || isLoading) return;
    onSubmit(trimmed);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="shrink-0 bg-white px-4 pb-4 pt-2 sm:px-6 sm:pb-5">
      <form
        onSubmit={handleSubmit}
        className="mx-auto w-full max-w-3xl"
        noValidate
      >
        <div
          className={`flex items-end gap-2 rounded-2xl border bg-slate-50/70 p-2 pl-4 transition-all duration-150 ${
            isLoading
              ? 'border-slate-200 bg-slate-50 opacity-80'
              : 'border-slate-200 shadow-[0_1px_4px_rgba(15,23,42,0.04)] focus-within:border-slate-400 focus-within:bg-white focus-within:shadow-[0_2px_10px_rgba(15,23,42,0.06)]'
          }`}
        >
          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            disabled={isLoading}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about products, categories, or prices…"
            aria-label="Message input"
            className="max-h-[168px] min-h-[28px] flex-1 resize-none bg-transparent py-1.5 text-[15px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:cursor-not-allowed"
          />

          <button
            type="submit"
            disabled={!canSend}
            aria-label={isLoading ? 'Sending message' : 'Send message'}
            title="Send message"
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/30 ${
              canSend
                ? 'cursor-pointer bg-slate-900 text-white hover:bg-slate-800 active:scale-95'
                : 'cursor-not-allowed bg-slate-200 text-slate-400'
            }`}
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowUp className="h-4 w-4" strokeWidth={2.25} />
            )}
          </button>
        </div>

        <p className="mt-2 text-center text-[11.5px] text-slate-400">
          Press Enter to send · Shift + Enter for a new line
        </p>
      </form>
    </div>
  );
}
