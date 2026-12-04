import { FFmpeg, FFFSType } from '@ffmpeg/ffmpeg';
import { toBlobURL } from '@ffmpeg/util';
import { parseFfmpegProbeOutput, parseTimestampSeconds } from './probe';
import { MediaInfo } from './types';

export interface ProgressUpdate {
  fraction: number;
  timeSecs: number;
  statusLine?: string;
}

class FfmpegWorkerClient {
  private ffmpeg: FFmpeg | null = null;
  private loadingPromise: Promise<void> | null = null;
  private isLoaded = false;

  async ensureLoaded(): Promise<void> {
    if (this.isLoaded && this.ffmpeg) return;
    if (this.loadingPromise) return this.loadingPromise;

    this.loadingPromise = (async () => {
      const ffmpeg = new FFmpeg();
      const baseURL = `${window.location.origin}/ffmpeg`;
      await ffmpeg.load({
        coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
        workerURL: await toBlobURL(`${baseURL}/ffmpeg-core.worker.js`, 'text/javascript'),
      });
      this.ffmpeg = ffmpeg;
      this.isLoaded = true;
    })();

    try {
      await this.loadingPromise;
    } finally {
      this.loadingPromise = null;
    }
  }

  private async safeMkdir(dir: string) {
    if (!this.ffmpeg) return;
    try {
      await this.ffmpeg.createDir(dir);
    } catch {
      // Directory already exists
    }
  }

  private async safeUnmount(dir: string) {
    if (!this.ffmpeg) return;
    try {
      await this.ffmpeg.unmount(dir);
    } catch {
      // Not mounted
    }
  }

  async probeFile(file: File): Promise<MediaInfo> {
    await this.ensureLoaded();
    const ffmpeg = this.ffmpeg!;

    await this.safeMkdir('/input');
    await this.safeUnmount('/input');
    await ffmpeg.mount(FFFSType.WORKERFS, { files: [file] }, '/input');

    const logs: string[] = [];
    const onLog = ({ message }: { message: string }) => {
      logs.push(message);
    };

    ffmpeg.on('log', onLog);
    try {
      // ffmpeg -i exits with code 1 when no output is specified; that's expected for probing
      await ffmpeg.exec(['-hide_banner', '-i', `/input/${file.name}`]);
    } catch {
      // Expected exit code 1
    } finally {
      ffmpeg.off('log', onLog);
      await this.safeUnmount('/input');
    }

    return parseFfmpegProbeOutput(logs.join('\n'), file.size);
  }

  async runJob(options: {
    inputFiles: File[];
    auxFiles?: { mountDir: string; file: File }[];
    virtualTextFiles?: { path: string; content: string }[];
    args: string[];
    outputName: string;
    totalDurationSecs?: number;
    onProgress?: (update: ProgressUpdate) => void;
    onLog?: (line: string) => void;
  }): Promise<{ blob: Blob; url: string }> {
    await this.ensureLoaded();
    const ffmpeg = this.ffmpeg!;

    await this.safeMkdir('/input');
    await this.safeMkdir('/output');
    await this.safeMkdir('/work');

    await this.safeUnmount('/input');
    await ffmpeg.mount(FFFSType.WORKERFS, { files: options.inputFiles }, '/input');

    const mountedAuxDirs: string[] = [];
    if (options.auxFiles) {
      for (const aux of options.auxFiles) {
        await this.safeMkdir(aux.mountDir);
        await this.safeUnmount(aux.mountDir);
        await ffmpeg.mount(FFFSType.WORKERFS, { files: [aux.file] }, aux.mountDir);
        mountedAuxDirs.push(aux.mountDir);
      }
    }

    if (options.virtualTextFiles) {
      for (const vtf of options.virtualTextFiles) {
        await ffmpeg.writeFile(vtf.path, new TextEncoder().encode(vtf.content));
      }
    }

    const onProgress = ({ progress, time }: { progress: number; time: number }) => {
      options.onProgress?.({
        fraction: Math.max(0, Math.min(1, progress)),
        timeSecs: time / 1_000_000,
      });
    };

    const recentLogs: string[] = [];
    const onLog = ({ message }: { message: string }) => {
      options.onLog?.(message);
      const trimmed = message.trim();
      if (trimmed) {
        recentLogs.push(trimmed);
        if (recentLogs.length > 15) recentLogs.shift();
      }
      const timeMatch = message.match(/time=(\d{2}:\d{2}:\d{2}(?:\.\d+)?)/);
      if (timeMatch) {
        const timeSecs = parseTimestampSeconds(timeMatch[1]);
        const dur = options.totalDurationSecs ?? 0;
        const fraction = dur > 0 ? Math.max(0, Math.min(1, timeSecs / dur)) : 0;
        options.onProgress?.({
          fraction,
          timeSecs,
          statusLine: trimmed,
        });
      }
    };

    ffmpeg.on('progress', onProgress);
    ffmpeg.on('log', onLog);

    try {
      const exitCode = await ffmpeg.exec(options.args);
      if (exitCode !== 0) {
        const tail = recentLogs.slice(-3).join(' | ');
        throw new Error(
          tail ? `FFmpeg exited (${exitCode}): ${tail}` : `FFmpeg exited with code ${exitCode}`,
        );
      }

      const data = await ffmpeg.readFile(`/output/${options.outputName}`);
      const bytes = data instanceof Uint8Array ? new Uint8Array(data) : new TextEncoder().encode(String(data));
      const blob = new Blob([bytes.buffer]);
      const url = URL.createObjectURL(blob);

      return { blob, url };
    } catch (err) {
      const tail = recentLogs.slice(-3).join(' | ');
      if (err instanceof Error && err.message.startsWith('FFmpeg exited')) {
        throw err;
      }
      throw new Error(tail ? `${String(err)} (${tail})` : String(err));
    } finally {
      ffmpeg.off('progress', onProgress);
      ffmpeg.off('log', onLog);
      try {
        await ffmpeg.deleteFile(`/output/${options.outputName}`);
      } catch {
        // Ignore if not created
      }
      await this.safeUnmount('/input');
      for (const dir of mountedAuxDirs) {
        await this.safeUnmount(dir);
      }
    }
  }

  cancel() {
    if (this.ffmpeg) {
      this.ffmpeg.terminate();
      this.ffmpeg = null;
      this.isLoaded = false;
    }
  }
}

export const ffmpegClient = new FfmpegWorkerClient();
