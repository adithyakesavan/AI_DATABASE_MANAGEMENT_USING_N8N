import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Copy, Database, RotateCcw } from 'lucide-react';
import { ChatMessage } from '../types/chat';
import { MarkdownRenderer } from './MarkdownRenderer';

interface MessageListProps {
  messages: ChatMessage[];
  isLoading: boolean;
  onRetry: (prompt: string, errorMessageId: string) => void;
}

function CopyReplyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? 'Copied message' : 'Copy message'}
      title={copied ? 'Copied' : 'Copy'}
      className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[12px] text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-600" />
          <span className="text-emerald-700">Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" />
          <span>Copy</span>
        </>
      )}
    </button>
  );
}

function formatMessageTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function MessageList({ messages, isLoading, onRetry }: MessageListProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const bottomAnchorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomAnchorRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'end',
    });
  }, [messages.length, isLoading]);

  return (
    <div
      ref={scrollContainerRef}
      className="flex-1 overflow-y-auto px-4 py-6 sm:px-6"
    >
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        {messages.map((msg) => {
          if (msg.role === 'user') {
            return (
              <div
                key={msg.id}
                className="animate-message-enter flex flex-col items-end"
              >
                <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-slate-900 px-4 py-2.5 text-[15px] leading-relaxed text-white sm:max-w-[75%] whitespace-pre-wrap break-words">
                  {msg.content}
                </div>
                <span className="mt-1.5 px-1 text-[11.5px] text-slate-400 tabular-nums">
                  {formatMessageTime(msg.createdAt)}
                </span>
              </div>
            );
          }

          return (
            <div
              key={msg.id}
              className="animate-message-enter group flex items-start gap-3"
            >
              <div
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
                  msg.isError
                    ? 'border-red-200 bg-red-50 text-red-600'
                    : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
                aria-hidden="true"
              >
                {msg.isError ? (
                  <AlertCircle className="h-4 w-4" />
                ) : (
                  <Database className="h-3.5 w-3.5" strokeWidth={1.9} />
                )}
              </div>

              <div className="min-w-0 flex-1">
                {msg.isError ? (
                  <div className="rounded-xl border border-red-200 bg-red-50/70 px-4 py-3 text-[14px] leading-relaxed text-red-800">
                    <p className="font-medium text-red-900">
                      Couldn’t get a response
                    </p>
                    <p className="mt-1 text-red-700 break-words">{msg.content}</p>
                    {msg.retryPrompt && (
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => onRetry(msg.retryPrompt!, msg.id)}
                        className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-[12.5px] font-medium text-red-800 transition-colors hover:bg-red-100/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Try again</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    <MarkdownRenderer content={msg.content} />
                    <div className="mt-2 flex items-center gap-2">
                      <span className="text-[11.5px] text-slate-400 tabular-nums">
                        {formatMessageTime(msg.createdAt)}
                      </span>
                      <span aria-hidden="true" className="text-slate-300 text-xs">
                        ·
                      </span>
                      <CopyReplyButton text={msg.content} />
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div
            className="animate-message-enter flex items-start gap-3"
            role="status"
            aria-live="polite"
            aria-label="Assistant is typing"
          >
            <div
              className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-700"
              aria-hidden="true"
            >
              <Database className="h-3.5 w-3.5" strokeWidth={1.9} />
            </div>
            <div className="flex h-8 items-center gap-1.5 px-1">
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-slate-500" />
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-slate-500" />
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-slate-500" />
              <span className="sr-only">Thinking…</span>
            </div>
          </div>
        )}

        <div ref={bottomAnchorRef} className="h-1" />
      </div>
    </div>
  );
}
