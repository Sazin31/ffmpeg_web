import { BuiltCommand, MediaInfo } from './types';
import { getSafeDestinationName } from './probe';

export type TabCategory =
  | 'Convert'
  | 'Audio'
  | 'Compress'
  | 'Trim'
  | 'Join'
  | 'Tools';

export type VideoContainer = 'mp4' | 'mkv' | 'webm' | 'avi' | 'mov' | 'ts';
export type AudioFormat = 'copy' | 'mp3' | 'm4a' | 'opus' | 'flac' | 'wav' | 'ogg';
export type OpusBitrate = '16k' | '24k' | '32k' | '64k' | '96k' | '128k';
export type CompressionPreset = 'Small' | 'Balanced' | 'High';
export type VideoCodecChoice = 'H264' | 'H265';
export type MaxResolution = 'Original' | 'P1080' | 'P720' | 'P480';
export type TrimMode = 'FastCopy' | 'PreciseEncode';
export type Rotation = 'None' | 'Rotate90Cw' | 'Rotate180' | 'Rotate270Cw';
export type Flip = 'None' | 'Horizontal' | 'Vertical';
export type PlaybackSpeed = '0.5' | '0.75' | '1.0' | '1.25' | '1.5' | '2.0';
export type ToolSubCategory =
  | 'Transform'
  | 'AudioTrack'
  | 'GifThumbnail'
  | 'AudioFilters';
export type AudioTrackAction = 'Remove' | 'Replace';
export type GifThumbnailMode = 'Gif' | 'Thumbnail';
export type SubtitleAction = 'ExtractSrt' | 'BurnIn';
export type AudioFilterAction = 'Volume' | 'Normalize' | 'Fade';
export type AudioChannelMode = 'Keep' | 'Mono' | 'Stereo';

export interface AppSettings {
  activeTab: TabCategory;
  darkTheme: boolean;
  customOutputName: string;

  // Convert
  convertContainer: VideoContainer;
  convertFastCopy: boolean;
  convertAudioCopy: boolean;

  // Audio
  audioFormat: AudioFormat;
  audioOpusBitrate: OpusBitrate;
  audioMp3Bitrate: string;
  audioChannels: AudioChannelMode;

  // Compress
  compressPreset: CompressionPreset;
  compressCodec: VideoCodecChoice;
  compressMaxRes: MaxResolution;

  // Trim
  trimStart: string;
  trimEnd: string;
  trimMode: TrimMode;

  // Join
  joinOutputName: string;

  // Tools
  activeTool: ToolSubCategory;
  toolRotation: Rotation;
  toolFlip: Flip;
  toolSpeed: PlaybackSpeed;
  toolAudioAction: AudioTrackAction;
  toolGifMode: GifThumbnailMode;
  toolGifFps: number;
  toolGifWidth: number;
  toolThumbnailTime: string;
  toolSubtitleAction: SubtitleAction;
  toolAudioFilterAction: AudioFilterAction;
  toolVolumeFactor: number;
  toolFadeInSecs: number;
  toolFadeOutSecs: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  activeTab: 'Convert',
  darkTheme: true,
  customOutputName: '',

  convertContainer: 'mp4',
  convertFastCopy: true,
  convertAudioCopy: true,

  audioFormat: 'copy',
  audioOpusBitrate: '64k',
  audioMp3Bitrate: '192k',
  audioChannels: 'Keep',

  compressPreset: 'Balanced',
  compressCodec: 'H264',
  compressMaxRes: 'Original',

  trimStart: '00:00:00',
  trimEnd: '00:00:10',
  trimMode: 'FastCopy',

  joinOutputName: 'joined_output.mp4',

  activeTool: 'Transform',
  toolRotation: 'None',
  toolFlip: 'None',
  toolSpeed: '1.0',
  toolAudioAction: 'Remove',
  toolGifMode: 'Gif',
  toolGifFps: 15,
  toolGifWidth: 480,
  toolThumbnailTime: '00:00:01',
  toolSubtitleAction: 'ExtractSrt',
  toolAudioFilterAction: 'Volume',
  toolVolumeFactor: 1.5,
  toolFadeInSecs: 2.0,
  toolFadeOutSecs: 2.0,
};

export function isFastRemuxCompatible(
  info: MediaInfo | undefined,
  target: VideoContainer,
): boolean {
  const v = (info?.videoCodec ?? '').toLowerCase();
  const a = (info?.audioCodec ?? '').toLowerCase();

  switch (target) {
    case 'mp4':
    case 'mov': {
      const vOk = !v || v.includes('h264') || v.includes('hevc') || v.includes('h265') || v.includes('av1');
      const aOk = !a || a.includes('aac') || a.includes('mp3') || a.includes('alac');
      return vOk && aOk;
    }
    case 'mkv':
    case 'ts':
      return true;
    case 'webm': {
      const vOk = !v || v.includes('vp8') || v.includes('vp9') || v.includes('av1');
      const aOk = !a || a.includes('opus') || a.includes('vorbis');
      return vOk && aOk;
    }
    case 'avi': {
      const vOk = !v || v.includes('mpeg4') || v.includes('h264') || v.includes('msmpeg4');
      const aOk = !a || a.includes('mp3') || a.includes('pcm');
      return vOk && aOk;
    }
  }
}

export function buildJobCommand(
  inputVirtualPath: string,
  originalName: string,
  info: MediaInfo | undefined,
  settings: AppSettings,
  existingOutputs: Set<string>,
  auxVirtualPaths?: { replaceAudioPath?: string; subtitlePath?: string },
): BuiltCommand {
  const args: string[] = ['-y', '-i', inputVirtualPath];
  let targetExt = 'mp4';
  let wasFastCopy = false;
  let requiresReencode = false;

  switch (settings.activeTab) {
    case 'Convert': {
      targetExt = settings.convertContainer;
      const canFastCopy =
        settings.convertFastCopy && isFastRemuxCompatible(info, settings.convertContainer);

      if (canFastCopy) {
        args.push('-c:v', 'copy');
        if (settings.convertAudioCopy) {
          args.push('-c:a', 'copy');
        } else {
          args.push('-c:a', settings.convertContainer === 'webm' ? 'libopus' : 'aac');
        }
        wasFastCopy = true;
      } else {
        requiresReencode = true;
        if (settings.convertContainer === 'webm') {
          args.push('-c:v', 'libvpx-vp9', '-crf', '30', '-b:v', '0', '-c:a', 'libopus');
        } else {
          args.push('-c:v', 'libx264', '-preset', 'medium', '-crf', '23', '-c:a', 'aac');
        }
      }
      if (settings.convertContainer === 'mp4') {
        args.push('-movflags', '+faststart');
      }
      break;
    }

    case 'Audio': {
      args.push('-vn');
      const srcAudio = (info?.audioCodec ?? '').toLowerCase();

      if (settings.audioFormat === 'copy') {
        if (srcAudio.startsWith('opus')) targetExt = 'opus';
        else if (srcAudio.startsWith('mp3')) targetExt = 'mp3';
        else if (srcAudio.startsWith('vorbis')) targetExt = 'ogg';
        else if (srcAudio.startsWith('flac')) targetExt = 'flac';
        else if (srcAudio.startsWith('pcm_')) targetExt = 'wav';
        else targetExt = 'm4a';

        args.push('-c:a', 'copy');
        wasFastCopy = true;
        break;
      }

      targetExt = settings.audioFormat;
      const canCopy =
        settings.audioChannels === 'Keep' &&
        ((settings.audioFormat === 'm4a' && srcAudio.startsWith('aac')) ||
          (settings.audioFormat === 'mp3' && srcAudio.startsWith('mp3')) ||
          (settings.audioFormat === 'opus' && srcAudio.startsWith('opus')) ||
          (settings.audioFormat === 'flac' && srcAudio.startsWith('flac')) ||
          (settings.audioFormat === 'ogg' && srcAudio.startsWith('vorbis')) ||
          (settings.audioFormat === 'wav' && srcAudio.startsWith('pcm_')));

      if (canCopy) {
        args.push('-c:a', 'copy');
        wasFastCopy = true;
      } else {
        switch (settings.audioFormat) {
          case 'mp3':
            args.push('-c:a', 'libmp3lame', '-b:a', settings.audioMp3Bitrate);
            break;
          case 'm4a':
            args.push('-c:a', 'aac', '-b:a', '192k');
            break;
          case 'opus': {
            const isUltraCompact =
              settings.audioOpusBitrate === '16k' || settings.audioOpusBitrate === '24k';
            if (settings.audioChannels === 'Stereo') {
              args.push('-ac', '2');
            } else if (settings.audioChannels === 'Mono' || isUltraCompact) {
              args.push('-ac', '1');
            }
            if (isUltraCompact) {
              args.push('-ar', '16000');
            }
            args.push(
              '-c:a',
              'libopus',
              '-b:a',
              settings.audioOpusBitrate,
              '-compression_level',
              '0',
            );
            break;
          }
          case 'flac':
            args.push('-c:a', 'flac');
            break;
          case 'wav':
            args.push('-c:a', 'pcm_s16le');
            break;
          case 'ogg':
            args.push('-c:a', 'libvorbis', '-q:a', '5');
            break;
        }

        if (settings.audioFormat !== 'opus') {
          if (settings.audioChannels === 'Mono') args.push('-ac', '1');
          if (settings.audioChannels === 'Stereo') args.push('-ac', '2');
        }
      }
      break;
    }

    case 'Compress': {
      targetExt = 'mp4';
      requiresReencode = true;
      const crf =
        settings.compressPreset === 'Small'
          ? '28'
          : settings.compressPreset === 'Balanced'
            ? '23'
            : '18';

      if (settings.compressCodec === 'H265') {
        args.push('-c:v', 'libx265', '-crf', crf, '-preset', 'medium');
      } else {
        args.push('-c:v', 'libx264', '-crf', crf, '-preset', 'medium');
      }

      const scaleMap: Record<MaxResolution, string | undefined> = {
        Original: undefined,
        P1080: "scale='min(1920,iw)':-2",
        P720: "scale='min(1280,iw)':-2",
        P480: "scale='min(854,iw)':-2",
      };
      const scaleFilter = scaleMap[settings.compressMaxRes];
      if (scaleFilter) {
        args.push('-vf', scaleFilter);
      }

      args.push('-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart');
      break;
    }

    case 'Trim': {
      const dotIdx = originalName.lastIndexOf('.');
      targetExt = dotIdx > 0 ? originalName.slice(dotIdx + 1) : 'mp4';

      const trimArgs = ['-y'];
      if (settings.trimStart.trim()) {
        trimArgs.push('-ss', settings.trimStart.trim());
      }
      if (settings.trimEnd.trim()) {
        trimArgs.push('-to', settings.trimEnd.trim());
      }
      trimArgs.push('-i', inputVirtualPath);

      args.length = 0;
      args.push(...trimArgs);

      if (settings.trimMode === 'FastCopy') {
        args.push('-c', 'copy');
        wasFastCopy = true;
      } else {
        requiresReencode = true;
        args.push('-c:v', 'libx264', '-crf', '20', '-c:a', 'aac');
      }
      break;
    }

    case 'Tools': {
      switch (settings.activeTool) {
        case 'Transform': {
          targetExt = 'mp4';
          requiresReencode = true;
          const vFilters: string[] = [];
          const aFilters: string[] = [];

          if (settings.toolRotation === 'Rotate90Cw') vFilters.push('transpose=1');
          if (settings.toolRotation === 'Rotate180') vFilters.push('transpose=1,transpose=1');
          if (settings.toolRotation === 'Rotate270Cw') vFilters.push('transpose=2');

          if (settings.toolFlip === 'Horizontal') vFilters.push('hflip');
          if (settings.toolFlip === 'Vertical') vFilters.push('vflip');

          const speed = parseFloat(settings.toolSpeed);
          if (speed !== 1.0) {
            vFilters.push(`setpts=${(1.0 / speed).toFixed(4)}*PTS`);
            aFilters.push(`atempo=${speed.toFixed(2)}`);
          }

          if (vFilters.length > 0) {
            args.push('-vf', vFilters.join(','));
          }
          if (aFilters.length > 0) {
            args.push('-af', aFilters.join(','));
          }
          args.push('-c:v', 'libx264', '-crf', '21', '-c:a', 'aac');
          break;
        }

        case 'AudioTrack': {
          targetExt = 'mp4';
          if (settings.toolAudioAction === 'Remove') {
            args.push('-an', '-c:v', 'copy');
            wasFastCopy = true;
          } else {
            const replacePath = auxVirtualPaths?.replaceAudioPath ?? '/input_audio/audio.mp3';
            args.push(
              '-i',
              replacePath,
              '-map',
              '0:v:0',
              '-map',
              '1:a:0',
              '-c:v',
              'copy',
              '-c:a',
              'aac',
              '-shortest',
            );
            wasFastCopy = true;
          }
          break;
        }

        case 'GifThumbnail': {
          if (settings.toolGifMode === 'Gif') {
            targetExt = 'gif';
            requiresReencode = true;
            args.push(
              '-vf',
              `fps=${settings.toolGifFps},scale=${settings.toolGifWidth}:-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse`,
              '-loop',
              '0',
            );
          } else {
            targetExt = 'png';
            args.length = 0;
            args.push(
              '-y',
              '-ss',
              settings.toolThumbnailTime.trim() || '00:00:01',
              '-i',
              inputVirtualPath,
              '-vframes',
              '1',
            );
          }
          break;
        }

        case 'AudioFilters': {
          targetExt = 'mp4';
          args.push('-c:v', 'copy');
          if (settings.toolAudioFilterAction === 'Volume') {
            args.push('-af', `volume=${settings.toolVolumeFactor.toFixed(2)}`);
          } else if (settings.toolAudioFilterAction === 'Normalize') {
            args.push('-af', 'loudnorm=I=-16:TP=-1.5:LRA=11');
          } else {
            const fadeIn = `afade=t=in:st=0:d=${settings.toolFadeInSecs.toFixed(1)}`;
            const dur = info?.durationSecs ?? 0;
            if (dur > settings.toolFadeOutSecs) {
              const outStart = Math.max(0, dur - settings.toolFadeOutSecs);
              args.push(
                '-af',
                `${fadeIn},afade=t=out:st=${outStart.toFixed(1)}:d=${settings.toolFadeOutSecs.toFixed(1)}`,
              );
            } else {
              args.push('-af', fadeIn);
            }
          }
          args.push('-c:a', 'aac');
          break;
        }
      }
      break;
    }

    case 'Join':
      targetExt = 'mp4';
      break;
  }

  const customRaw = settings.customOutputName.trim();
  const sanitizedCustom = customRaw
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '')
    .replace(/\.[^.]+$/, '')
    .trim();
  const baseNameForOutput = sanitizedCustom.length > 0 ? sanitizedCustom : originalName;

  const outputName = getSafeDestinationName(baseNameForOutput, targetExt, existingOutputs);
  args.push(`/output/${outputName}`);

  return { args, outputName, wasFastCopy, requiresReencode };
}

export function buildJoinCommand(
  concatListVirtualPath: string,
  outputName: string,
): BuiltCommand {
  const cleanName = outputName.trim() || 'joined_output.mp4';
  const args = [
    '-y',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    concatListVirtualPath,
    '-c',
    'copy',
    `/output/${cleanName}`,
  ];
  return {
    args,
    outputName: cleanName,
    wasFastCopy: true,
    requiresReencode: false,
  };
}

export function formatCommandDisplay(args: string[]): string {
  const formatted = args.map((arg) => (arg.includes(' ') ? `"${arg}"` : arg));
  return `ffmpeg ${formatted.join(' ')}`;
}
