import { Download, Trash2, CheckCircle2, AlertCircle, Loader2, Zap } from 'lucide-react';
import { QueueItem } from '../lib/ffmpeg/types';
import { formatFileSize } from '../lib/ffmpeg/probe';

interface QueueListProps {
  queue: QueueItem[];
  isRunning: boolean;
  onRemove: (id: string) => void;
  onClearAll: () => void;
}

export function QueueList({ queue, isRunning, onRemove, onClearAll }: QueueListProps) {
  if (queue.length === 0) return null;

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold">Queue ({queue.length})</h2>
        {!isRunning && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs text-slate-500 hover:text-red-500 transition-colors cursor-pointer"
          >
            Clear All
          </button>
        )}
      </div>

      <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
        {queue.map((item) => (
          <div
            key={item.id}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-medium">{item.fileName}</span>
                  <span className="shrink-0 text-xs text-slate-500 dark:text-slate-400">
                    {formatFileSize(item.file.size)}
                  </span>
                  {item.wasFastCopy && item.status === 'Done' && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      <Zap className="h-3 w-3" /> Fast Copy
                    </span>
                  )}
                </div>

                {item.info && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {item.info.durationStr || 'Unknown duration'}
                    {item.info.videoCodec ? ` • ${item.info.videoCodec}` : ''}
                    {item.info.width && item.info.height ? ` (${item.info.width}×${item.info.height})` : ''}
                    {item.info.audioCodec ? ` • ${item.info.audioCodec}` : ''}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {item.status === 'Probing' && (
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Probing
                  </span>
                )}
                {item.status === 'Converting' && (
                  <span className="inline-flex items-center gap-1 text-xs text-blue-500 font-medium">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    {Math.round(item.progressFraction * 100)}%
                  </span>
                )}
                {item.status === 'Done' && item.outputUrl && (
                  <a
                    href={item.outputUrl}
                    download={item.outputName}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1 text-xs font-medium transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </a>
                )}
                {item.status === 'Done' && !item.outputUrl && (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                )}
                {item.status === 'Failed' && (
                  <span
                    className="inline-flex items-center gap-1 text-xs text-red-500"
                    title={item.errorDetails}
                  >
                    <AlertCircle className="h-4 w-4" /> Failed
                  </span>
                )}

                {!isRunning && (
                  <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    className="p-1 text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
                    title="Remove"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {item.status === 'Converting' && (
              <div className="mt-2">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full bg-blue-600 transition-all duration-200"
                    style={{ width: `${Math.round(item.progressFraction * 100)}%` }}
                  />
                </div>
                {(item.outTime || item.speed) && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate font-mono">
                    {item.outTime ? `Processed: ${item.outTime}` : ''}
                    {item.outTime && item.speed ? ' • ' : ''}
                    {item.speed}
                  </p>
                )}
              </div>
            )}

            {item.status === 'Failed' && item.errorDetails && (
              <p className="mt-2 text-[11px] text-red-500 font-mono break-all">
                {item.errorDetails}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
