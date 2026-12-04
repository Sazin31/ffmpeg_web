import { Cpu, Moon, Sun, Zap, CheckCircle2, Loader2 } from 'lucide-react';

interface HeaderProps {
  wasmReady: boolean;
  wasmLoading: boolean;
  darkTheme: boolean;
  onToggleTheme: () => void;
}

export function Header({ wasmReady, wasmLoading, darkTheme, onToggleTheme }: HeaderProps) {
  const isMultiThread = typeof crossOriginIsolated !== 'undefined' && crossOriginIsolated;
  const hasWebGpu = typeof navigator !== 'undefined' && 'gpu' in navigator;

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
          <Zap className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-lg font-bold tracking-tight">FFmpeg Essentials Web</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Zero-Upload Browser Studio • 100% Client-Side
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
            wasmReady
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
              : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
          }`}
        >
          {wasmReady ? (
            <CheckCircle2 className="h-3.5 w-3.5" />
          ) : wasmLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : null}
          {wasmReady ? 'FFmpeg WASM Ready' : wasmLoading ? 'Loading WASM...' : 'WASM Standby'}
        </span>

        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
            isMultiThread
              ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
              : 'bg-slate-500/10 text-slate-600 dark:text-slate-400'
          }`}
          title={
            isMultiThread
              ? 'SharedArrayBuffer active (COOP/COEP)'
              : 'Single-thread fallback (COOP/COEP headers missing)'
          }
        >
          <Cpu className="h-3.5 w-3.5" />
          {isMultiThread ? 'Multi-Thread' : 'Single-Thread'}
        </span>

        <span
          className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
            hasWebGpu
              ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400'
              : 'bg-slate-500/10 text-slate-500 dark:text-slate-400'
          }`}
        >
          {hasWebGpu ? 'WebGPU' : 'No WebGPU'}
        </span>

        <button
          type="button"
          onClick={onToggleTheme}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          {darkTheme ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          {darkTheme ? 'Light' : 'Dark'}
        </button>
      </div>
    </header>
  );
}
