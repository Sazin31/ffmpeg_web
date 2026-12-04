import { useState } from 'react';
import { ChevronDown, ChevronRight, Terminal } from 'lucide-react';

interface CommandPreviewProps {
  command: string;
}

export function CommandPreview({ command }: CommandPreviewProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between px-4 py-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
      >
        <span className="inline-flex items-center gap-2">
          <Terminal className="h-3.5 w-3.5 text-blue-500" />
          Live FFmpeg Command Preview
        </span>
        {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
      </button>

      {open && (
        <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-950 p-3 text-xs font-mono text-emerald-400 overflow-x-auto">
          <code>{command}</code>
        </div>
      )}
    </div>
  );
}
