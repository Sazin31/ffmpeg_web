import { describe, expect, it } from 'vitest';
import {
  buildJobCommand,
  buildJoinCommand,
  DEFAULT_SETTINGS,
  formatCommandDisplay,
  isFastRemuxCompatible,
} from '../presets';
import {
  formatFileSize,
  getSafeDestinationName,
  parseFfmpegProbeOutput,
  parseTimestampSeconds,
} from '../probe';

describe('probe.ts', () => {
  it('parses ffmpeg -i stderr output accurately', () => {
    const sample = `
Input #0, mpegts, from 'sample.ts':
  Duration: 00:02:15.50, start: 1.400000, bitrate: 2500 kb/s
  Stream #0:0[0x100]: Video: h264 (High), yuv420p, 1920x1080 [SAR 1:1 DAR 16:9], 30 fps, 30 tbr
  Stream #0:1[0x101]: Audio: aac (LC), 48000 Hz, stereo, fltp, 128 kb/s
`;
    const info = parseFfmpegProbeOutput(sample, 1024 * 1024 * 50);
    expect(info.durationSecs).toBeCloseTo(135.5, 2);
    expect(info.videoCodec).toBe('h264');
    expect(info.audioCodec).toBe('aac');
    expect(info.width).toBe(1920);
    expect(info.height).toBe(1080);
    expect(info.fps).toBe(30);
    expect(formatFileSize(info.fileSizeBytes)).toBe('50.0 MB');
  });

  it('parses timestamps and generates collision-free names', () => {
    expect(parseTimestampSeconds('01:02:03.5')).toBeCloseTo(3723.5, 2);
    const existing = new Set(['video.mp4', 'video_1.mp4']);
    expect(getSafeDestinationName('video.ts', 'mp4', existing)).toBe('video_2.mp4');
  });
});

describe('presets.ts', () => {
  it('detects fast-remux compatibility for TS -> MP4', () => {
    const info = {
      durationSecs: 10,
      durationStr: '00:00:10.00',
      videoCodec: 'h264',
      audioCodec: 'aac',
      fileSizeBytes: 1000,
    };
    expect(isFastRemuxCompatible(info, 'mp4')).toBe(true);
    expect(isFastRemuxCompatible(info, 'webm')).toBe(false);
  });

  it('builds audio extraction command for Opus', () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      activeTab: 'Audio' as const,
      audioFormat: 'opus' as const,
      audioOpusBitrate: '64k' as const,
    };
    const cmd = buildJobCommand('/input/movie.mp4', 'movie.mp4', undefined, settings, new Set());
    expect(cmd.args).toContain('-vn');
    expect(cmd.args).toContain('libopus');
    expect(cmd.args).toContain('64k');
    expect(cmd.outputName).toBe('movie.opus');
  });

  it('builds fast-copy trim command', () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      activeTab: 'Trim' as const,
      trimStart: '00:00:05',
      trimEnd: '00:00:15',
      trimMode: 'FastCopy' as const,
    };
    const cmd = buildJobCommand('/input/clip.mp4', 'clip.mp4', undefined, settings, new Set());
    expect(cmd.wasFastCopy).toBe(true);
    expect(cmd.args).toContain('-ss');
    expect(cmd.args).toContain('00:00:05');
    expect(cmd.args).toContain('-c');
    expect(cmd.args).toContain('copy');
  });

  it('builds join concat demuxer command', () => {
    const cmd = buildJoinCommand('/work/concat.txt', 'merged.mp4');
    expect(cmd.wasFastCopy).toBe(true);
    expect(formatCommandDisplay(cmd.args)).toContain('-f concat -safe 0 -i /work/concat.txt -c copy');
  });

  it('sanitizes customOutputName and preserves target extension', () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      activeTab: 'Audio' as const,
      audioFormat: 'opus' as const,
      customOutputName: 'my:/audio*?',
    };
    const cmd = buildJobCommand('/input/movie.mp4', 'movie.mp4', undefined, settings, new Set());
    expect(cmd.outputName).toBe('myaudio.opus');
    expect(cmd.args[cmd.args.length - 1]).toBe('/output/myaudio.opus');
  });

  it('uses fast stream copy in Audio tab when source codec matches or format is copy', () => {
    const info = {
      durationSecs: 10,
      durationStr: '00:00:10.00',
      videoCodec: 'h264',
      audioCodec: 'aac',
      fileSizeBytes: 1000,
    };
    const m4aSettings = {
      ...DEFAULT_SETTINGS,
      activeTab: 'Audio' as const,
      audioFormat: 'm4a' as const,
    };
    const m4aCmd = buildJobCommand('/input/movie.mp4', 'movie.mp4', info, m4aSettings, new Set());
    expect(m4aCmd.wasFastCopy).toBe(true);
    expect(m4aCmd.args).toContain('-c:a');
    expect(m4aCmd.args).toContain('copy');
    expect(m4aCmd.outputName).toBe('movie.m4a');

    const copySettings = {
      ...DEFAULT_SETTINGS,
      activeTab: 'Audio' as const,
      audioFormat: 'copy' as const,
    };
    const copyCmd = buildJobCommand('/input/movie.mp4', 'movie.mp4', info, copySettings, new Set());
    expect(copyCmd.wasFastCopy).toBe(true);
    expect(copyCmd.outputName).toBe('movie.m4a');
  });
});
