import { ArrowUpRight, Database } from 'lucide-react';

const STARTER_PROMPTS = [
  'Show all available products',
  'Show me Electronics products',
  'Which product is the cheapest?',
] as const;

interface EmptyStateProps {
  onSelectPrompt: (prompt: string) => void;
  disabled?: boolean;
}

export function EmptyState({ onSelectPrompt, disabled = false }: EmptyStateProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-5 py-12">
      <div className="w-full max-w-2xl text-center">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <Database className="h-5 w-5" strokeWidth={1.75} />
        </div>

        <h1 className="text-[26px] font-semibold tracking-tight text-slate-950 sm:text-[30px] text-balance">
          What would you like to look up?
        </h1>
        <p className="mx-auto mt-2.5 max-w-md text-[15px] leading-relaxed text-slate-500">
          Ask questions in plain English to browse products, filter categories,
          or compare prices from your database.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3 text-left">
          {STARTER_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={disabled}
              onClick={() => onSelectPrompt(prompt)}
              className="group flex cursor-pointer flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-4 text-left transition-all duration-150 hover:border-slate-300 hover:bg-slate-50/80 hover:shadow-[0_2px_8px_rgba(15,23,42,0.05)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="text-[14px] font-medium leading-snug text-slate-800 group-hover:text-slate-950">
                {prompt}
              </span>
              <span className="mt-4 inline-flex items-center gap-1 text-[12px] font-medium text-slate-400 transition-colors group-hover:text-slate-700">
                <span>Ask</span>
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
