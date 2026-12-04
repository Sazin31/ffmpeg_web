import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Play, Square } from 'lucide-react';
import { Header } from './components/Header';
import { DropZone } from './components/DropZone';
import { QueueList } from './components/QueueList';
import { PresetTabs } from './components/PresetTabs';
import { CommandPreview } from './components/CommandPreview';
import {
  AppSettings,
  buildJobCommand,
  buildJoinCommand,
  DEFAULT_SETTINGS,
  formatCommandDisplay,
} from './lib/ffmpeg/presets';
import { QueueItem } from './lib/ffmpeg/types';
import { ffmpegClient } from './lib/ffmpeg/workerClient';

const SETTINGS_KEY = 'ffmpeg_essentials_web_settings_v1';
const LARGE_REENCODE_BYTES = 500 * 1024 * 1024; // 500 MB

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_SETTINGS;
}

export function App() {
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [wasmReady, setWasmReady] = useState(false);
  const [wasmLoading, setWasmLoading] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [auxAudioFile, setAuxAudioFile] = useState<File | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.darkTheme);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  }, [settings]);

  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const ensureWasm = async () => {
    if (wasmReady) return;
    setWasmLoading(true);
    try {
      await ffmpegClient.ensureLoaded();
      setWasmReady(true);
    } finally {
      setWasmLoading(false);
    }
  };

  const handleFilesAdded = async (files: File[]) => {
    const newItems: QueueItem[] = files.map((file) => ({
      id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
      file,
      fileName: file.name,
      status: 'Probing',
      progressFraction: 0,
      speed: '',
      outTime: '',
      wasFastCopy: false,
    }));

    setQueue((prev) => [...prev, ...newItems]);

    try {
      await ensureWasm();
      for (const item of newItems) {
        try {
          const info = await ffmpegClient.probeFile(item.file);
          setQueue((prev) =>
            prev.map((q) => (q.id === item.id ? { ...q, info, status: 'Pending' } : q)),
          );
        } catch (err) {
          setQueue((prev) =>
            prev.map((q) =>
              q.id === item.id
                ? { ...q, status: 'Pending', probeError: String(err) }
                : q,
            ),
          );
        }
      }
    } catch (err) {
      console.error('Failed to initialize FFmpeg WASM:', err);
    }
  };

  const previewCommand = useMemo(() => {
    if (settings.activeTab === 'Join') {
      return formatCommandDisplay(
        buildJoinCommand('/work/concat.txt', settings.joinOutputName).args,
      );
    }
    const first = queue[0];
    const sampleName = first?.fileName ?? 'input.mp4';
    const cmd = buildJobCommand(
      `/input/${sampleName}`,
      sampleName,
      first?.info,
      settings,
      new Set(),
      {
        replaceAudioPath: auxAudioFile ? `/input_audio/${auxAudioFile.name}` : undefined,
      },
    );
    return formatCommandDisplay(cmd.args);
  }, [queue, settings, auxAudioFile]);

  const showLargeReencodeWarning = useMemo(() => {
    if (queue.length === 0) return false;
    const first = queue[0];
    const cmd = buildJobCommand(
      `/input/${first.fileName}`,
      first.fileName,
      first.info,
      settings,
      new Set(),
    );
    return cmd.requiresReencode && queue.some((q) => q.file.size > LARGE_REENCODE_BYTES);
  }, [queue, settings]);

  const handleStart = async () => {
    if (isRunning || queue.length === 0) return;
    setIsRunning(true);

    try {
      await ensureWasm();

      if (settings.activeTab === 'Join' && queue.length > 1) {
        const listContent = queue
          .map((q) => `file '/input/${q.fileName.replace(/'/g, "'\\''")}'`)
          .join('\n');
        const joinCmd = buildJoinCommand('/work/concat.txt', settings.joinOutputName);

        setQueue((prev) =>
          prev.map((q, idx) =>
            idx === 0 ? { ...q, status: 'Converting', progressFraction: 0 } : q,
          ),
        );

        const totalDurationSecs = queue.reduce(
          (acc, q) => acc + (q.info?.durationSecs ?? 0),
          0,
        );

        const { url } = await ffmpegClient.runJob({
          inputFiles: queue.map((q) => q.file),
          virtualTextFiles: [{ path: '/work/concat.txt', content: listContent }],
          args: joinCmd.args,
          outputName: joinCmd.outputName,
          totalDurationSecs,
          onProgress: ({ fraction, timeSecs, statusLine }) => {
            setQueue((prev) =>
              prev.map((q, idx) =>
                idx === 0
                  ? {
                      ...q,
                      progressFraction: fraction,
                      outTime: `${timeSecs.toFixed(1)}s`,
                      speed: statusLine ?? q.speed,
                    }
                  : q,
              ),
            );
          },
        });

        setQueue((prev) =>
          prev.map((q, idx) =>
            idx === 0
              ? {
                  ...q,
                  status: 'Done',
                  progressFraction: 1,
                  outputUrl: url,
                  outputName: joinCmd.outputName,
                  wasFastCopy: true,
                }
              : { ...q, status: 'Done', progressFraction: 1 },
          ),
        );
        return;
      }

      const existingOutputs = new Set<string>();
      for (const item of queue) {
        if (item.status === 'Done') continue;

        const auxFiles: { mountDir: string; file: File }[] = [];
        if (
          settings.activeTab === 'Tools' &&
          settings.activeTool === 'AudioTrack' &&
          settings.toolAudioAction === 'Replace' &&
          auxAudioFile
        ) {
          auxFiles.push({ mountDir: '/input_audio', file: auxAudioFile });
        }
        const cmd = buildJobCommand(
          `/input/${item.fileName}`,
          item.fileName,
          item.info,
          settings,
          existingOutputs,
          {
            replaceAudioPath: auxAudioFile ? `/input_audio/${auxAudioFile.name}` : undefined,
          },
        );
        existingOutputs.add(cmd.outputName);

        setQueue((prev) =>
          prev.map((q) =>
            q.id === item.id ? { ...q, status: 'Converting', progressFraction: 0 } : q,
          ),
        );

        try {
          const { url } = await ffmpegClient.runJob({
            inputFiles: [item.file],
            auxFiles,
            args: cmd.args,
            outputName: cmd.outputName,
            totalDurationSecs: item.info?.durationSecs,
            onProgress: ({ fraction, timeSecs, statusLine }) => {
              setQueue((prev) =>
                prev.map((q) =>
                  q.id === item.id
                    ? {
                        ...q,
                        progressFraction: fraction,
                        outTime: `${timeSecs.toFixed(1)}s`,
                        speed: statusLine ?? q.speed,
                      }
                    : q,
                ),
              );
            },
          });

          setQueue((prev) =>
            prev.map((q) =>
              q.id === item.id
                ? {
                    ...q,
                    status: 'Done',
                    progressFraction: 1,
                    outputUrl: url,
                    outputName: cmd.outputName,
                    wasFastCopy: cmd.wasFastCopy,
                  }
                : q,
            ),
          );
        } catch (err) {
          setQueue((prev) =>
            prev.map((q) =>
              q.id === item.id
                ? { ...q, status: 'Failed', errorDetails: String(err) }
                : q,
            ),
          );
        }
      }
    } finally {
      setIsRunning(false);
    }
  };

  const handleCancel = () => {
    ffmpegClient.cancel();
    setWasmReady(false);
    setIsRunning(false);
    setQueue((prev) =>
      prev.map((q) =>
        q.status === 'Converting' || q.status === 'Pending'
          ? { ...q, status: 'Cancelled' }
          : q,
      ),
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <div className="mx-auto max-w-4xl px-4 py-6 space-y-5">
        <Header
          wasmReady={wasmReady}
          wasmLoading={wasmLoading}
          darkTheme={settings.darkTheme}
          onToggleTheme={() => updateSettings({ darkTheme: !settings.darkTheme })}
        />

        <DropZone queueLength={queue.length} onFilesAdded={handleFilesAdded} />

        {showLargeReencodeWarning && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <strong>Large File Re-encode Advisory:</strong> One or more files exceed 500 MB and
              require full WASM re-encoding. This may be slow or hit browser memory limits. Fast
              Stream Copy (<code>-c copy</code>) and Audio Extraction work on 1 GB+ files without
              issue.
            </div>
          </div>
        )}

        <QueueList
          queue={queue}
          isRunning={isRunning}
          onRemove={(id) => setQueue((prev) => prev.filter((q) => q.id !== id))}
          onClearAll={() => setQueue([])}
        />

        <PresetTabs
          settings={settings}
          onChange={updateSettings}
          auxAudioFile={auxAudioFile}
          onAuxAudioChange={setAuxAudioFile}
        />

        <CommandPreview command={previewCommand} />

        <div className="flex justify-end gap-3">
          {isRunning ? (
            <button
              type="button"
              onClick={handleCancel}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 hover:bg-red-500 text-white px-5 py-2.5 text-sm font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <Square className="h-4 w-4" />
              Cancel
            </button>
          ) : (
            <button
              type="button"
              disabled={queue.length === 0}
              onClick={handleStart}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:pointer-events-none text-white px-6 py-2.5 text-sm font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <Play className="h-4 w-4" />
              Start Processing
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
