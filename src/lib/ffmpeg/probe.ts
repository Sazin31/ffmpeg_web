import { MediaInfo } from './types';

export function parseTimestampSeconds(s: string): number {
  const parts = s.trim().split(':');
  if (parts.length === 3) {
    const h = parseFloat(parts[0]) || 0;
    const m = parseFloat(parts[1]) || 0;
    const sec = parseFloat(parts[2]) || 0;
    return h * 3600 + m * 60 + sec;
  }
  if (parts.length === 2) {
    const m = parseFloat(parts[0]) || 0;
    const sec = parseFloat(parts[1]) || 0;
    return m * 60 + sec;
  }
  return parseFloat(s) || 0;
}

function parseResolutionToken(tok: string): [number, number] | undefined {
  const clean = tok.trim().split(/\s+/)[0] ?? '';
  const parts = clean.split('x');
  if (parts.length === 2) {
    const w = Number(parts[0]);
    const h = Number(parts[1]);
    if (Number.isInteger(w) && Number.isInteger(h) && w > 0 && h > 0 && w < 16384 && h < 16384) {
      return [w, h];
    }
  }
  return undefined;
}

export function parseFfmpegProbeOutput(text: string, fileSizeBytes = 0): MediaInfo {
  const info: MediaInfo = {
    durationSecs: 0,
    durationStr: '',
    fileSizeBytes,
  };

  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();

    if (trimmed.startsWith('Duration:')) {
      const durPart = trimmed.split(',')[0] ?? '';
      const durStr = durPart.replace(/^Duration:/, '').trim();
      info.durationStr = durStr;
      info.durationSecs = parseTimestampSeconds(durStr);
    }

    if (trimmed.startsWith('Stream #')) {
      if (trimmed.includes('Video:') && !info.videoCodec) {
        const videoPart = trimmed.split('Video:')[1] ?? '';
        const tokens = videoPart.split(',').map((s) => s.trim());
        if (tokens[0]) {
          info.videoCodec = tokens[0].split(/\s+/)[0] || tokens[0];
        }
        for (const tok of tokens) {
          const res = parseResolutionToken(tok);
          if (res) {
            info.width = res[0];
            info.height = res[1];
            break;
          }
        }
        for (const tok of tokens) {
          if (tok.endsWith('fps')) {
            const num = parseFloat(tok.slice(0, -3).trim());
            if (!Number.isNaN(num)) {
              info.fps = num;
              break;
            }
          }
        }
      } else if (trimmed.includes('Audio:') && !info.audioCodec) {
        const audioPart = trimmed.split('Audio:')[1] ?? '';
        const firstToken = (audioPart.split(',')[0] ?? '').trim();
        info.audioCodec = firstToken.split(/\s+/)[0] || firstToken;
      } else if (trimmed.includes('Subtitle:') && !info.subtitleCodec) {
        const subPart = trimmed.split('Subtitle:')[1] ?? '';
        const firstToken = (subPart.split(',')[0] ?? '').trim();
        info.subtitleCodec = firstToken.split(/\s+/)[0] || firstToken;
      }
    }
  }

  return info;
}

export function formatFileSize(bytes: number): string {
  const KB = 1024;
  const MB = KB * 1024;
  const GB = MB * 1024;

  if (bytes >= GB) return `${(bytes / GB).toFixed(2)} GB`;
  if (bytes >= MB) return `${(bytes / MB).toFixed(1)} MB`;
  if (bytes >= KB) return `${(bytes / KB).toFixed(1)} KB`;
  return `${bytes} B`;
}

export function getSafeDestinationName(
  originalName: string,
  targetExt: string,
  existingNames: Set<string>,
): string {
  const lastDot = originalName.lastIndexOf('.');
  const stem = lastDot > 0 ? originalName.slice(0, lastDot) : originalName || 'output';
  const cleanExt = targetExt.replace(/^\.+/, '');

  let candidate = `${stem}.${cleanExt}`;
  if (!existingNames.has(candidate)) {
    return candidate;
  }

  let counter = 1;
  while (true) {
    candidate = `${stem}_${counter}.${cleanExt}`;
    if (!existingNames.has(candidate)) {
      return candidate;
    }
    counter += 1;
  }
}
