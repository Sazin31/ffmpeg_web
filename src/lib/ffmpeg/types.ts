export interface MediaInfo {
  durationSecs: number;
  durationStr: string;
  videoCodec?: string;
  audioCodec?: string;
  subtitleCodec?: string;
  width?: number;
  height?: number;
  fps?: number;
  fileSizeBytes: number;
}

export type QueueItemStatus =
  | 'Pending'
  | 'Probing'
  | 'Converting'
  | 'Done'
  | 'Failed'
  | 'Cancelled';

export interface QueueItem {
  id: string;
  file: File;
  fileName: string;
  info?: MediaInfo;
  probeError?: string;
  status: QueueItemStatus;
  progressFraction: number;
  speed: string;
  outTime: string;
  outputUrl?: string;
  outputName?: string;
  wasFastCopy: boolean;
  errorDetails?: string;
}

export interface BuiltCommand {
  args: string[];
  outputName: string;
  wasFastCopy: boolean;
  requiresReencode: boolean;
}
