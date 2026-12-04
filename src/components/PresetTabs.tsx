import {
  AppSettings,
  AudioChannelMode,
  AudioFilterAction,
  AudioFormat,
  AudioTrackAction,
  CompressionPreset,
  Flip,
  GifThumbnailMode,
  MaxResolution,
  OpusBitrate,
  PlaybackSpeed,
  Rotation,
  TabCategory,
  ToolSubCategory,
  TrimMode,
  VideoCodecChoice,
  VideoContainer,
} from '../lib/ffmpeg/presets';

interface PresetTabsProps {
  settings: AppSettings;
  onChange: (patch: Partial<AppSettings>) => void;
  auxAudioFile: File | null;
  onAuxAudioChange: (f: File | null) => void;
}

const TABS: { id: TabCategory; label: string }[] = [
  { id: 'Convert', label: 'Convert' },
  { id: 'Audio', label: 'Audio' },
  { id: 'Compress', label: 'Compress' },
  { id: 'Trim', label: 'Trim' },
  { id: 'Join', label: 'Join' },
  { id: 'Tools', label: 'Tools' },
];

export function PresetTabs({
  settings,
  onChange,
  auxAudioFile,
  onAuxAudioChange,
}: PresetTabsProps) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-3 mb-4">
        {TABS.map((tab) => {
          const active = settings.activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange({ activeTab: tab.id })}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {settings.activeTab === 'Convert' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium mb-1">Target Container</label>
            <select
              value={settings.convertContainer}
              onChange={(e) => onChange({ convertContainer: e.target.value as VideoContainer })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
            >
              <option value="mp4">MP4 (Universal)</option>
              <option value="mkv">MKV (Matroska)</option>
              <option value="webm">WebM (Web Optimized)</option>
              <option value="mov">MOV (QuickTime)</option>
              <option value="avi">AVI (Legacy)</option>
              <option value="ts">TS (Transport Stream)</option>
            </select>
          </div>
          <div className="flex flex-col justify-center gap-2">
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={settings.convertFastCopy}
                onChange={(e) => onChange({ convertFastCopy: e.target.checked })}
                className="rounded border-slate-300"
              />
              Fast Stream Copy (-c:v copy when compatible)
            </label>
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={settings.convertAudioCopy}
                onChange={(e) => onChange({ convertAudioCopy: e.target.checked })}
                className="rounded border-slate-300"
              />
              Copy Audio Stream (-c:a copy)
            </label>
          </div>
        </div>
      )}

      {settings.activeTab === 'Audio' && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium mb-1">Audio Format</label>
            <select
              value={settings.audioFormat}
              onChange={(e) => onChange({ audioFormat: e.target.value as AudioFormat })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
            >
              <option value="copy">Keep Original (Fast Stream Copy)</option>
              <option value="mp3">MP3 (libmp3lame)</option>
              <option value="m4a">AAC / M4A</option>
              <option value="opus">Opus (High Efficiency)</option>
              <option value="flac">FLAC (Lossless)</option>
              <option value="wav">WAV (PCM 16-bit)</option>
              <option value="ogg">OGG (Vorbis)</option>
            </select>
          </div>

          {settings.audioFormat === 'opus' && (
            <div>
              <label className="block text-xs font-medium mb-1">Opus Bitrate</label>
              <select
                value={settings.audioOpusBitrate}
                onChange={(e) => onChange({ audioOpusBitrate: e.target.value as OpusBitrate })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
              >
                <option value="16k">16 kbps (Ultra-Compact Voice)</option>
                <option value="24k">24 kbps (Voice)</option>
                <option value="32k">32 kbps (Voice)</option>
                <option value="64k">64 kbps (Podcast)</option>
                <option value="96k">96 kbps (Music)</option>
                <option value="128k">128 kbps (High Fidelity)</option>
              </select>
            </div>
          )}

          {settings.audioFormat === 'mp3' && (
            <div>
              <label className="block text-xs font-medium mb-1">MP3 Bitrate</label>
              <select
                value={settings.audioMp3Bitrate}
                onChange={(e) => onChange({ audioMp3Bitrate: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
              >
                <option value="32k">32 kbps (Voice / Compact)</option>
                <option value="48k">48 kbps (Speech)</option>
                <option value="64k">64 kbps (Small Size)</option>
                <option value="96k">96 kbps (Standard)</option>
                <option value="128k">128 kbps</option>
                <option value="192k">192 kbps</option>
                <option value="320k">320 kbps</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium mb-1">Channels</label>
            <select
              value={settings.audioChannels}
              onChange={(e) => onChange({ audioChannels: e.target.value as AudioChannelMode })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
            >
              <option value="Keep">Keep Original</option>
              <option value="Mono">Mono (1 ch)</option>
              <option value="Stereo">Stereo (2 ch)</option>
            </select>
          </div>
        </div>
      )}

      {settings.activeTab === 'Compress' && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium mb-1">Compression Preset</label>
            <select
              value={settings.compressPreset}
              onChange={(e) => onChange({ compressPreset: e.target.value as CompressionPreset })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
            >
              <option value="Small">Small Size (CRF 28)</option>
              <option value="Balanced">Balanced (CRF 23)</option>
              <option value="High">High Quality (CRF 18)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Video Codec</label>
            <select
              value={settings.compressCodec}
              onChange={(e) => onChange({ compressCodec: e.target.value as VideoCodecChoice })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
            >
              <option value="H264">H.264 (libx264)</option>
              <option value="H265">H.265 (libx265)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Max Resolution</label>
            <select
              value={settings.compressMaxRes}
              onChange={(e) => onChange({ compressMaxRes: e.target.value as MaxResolution })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
            >
              <option value="Original">Original</option>
              <option value="P1080">Max 1080p</option>
              <option value="P720">Max 720p</option>
              <option value="P480">Max 480p</option>
            </select>
          </div>
        </div>
      )}

      {settings.activeTab === 'Trim' && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium mb-1">Start Time (HH:MM:SS)</label>
            <input
              type="text"
              value={settings.trimStart}
              onChange={(e) => onChange({ trimStart: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">End Time (HH:MM:SS)</label>
            <input
              type="text"
              value={settings.trimEnd}
              onChange={(e) => onChange({ trimEnd: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Trim Mode</label>
            <select
              value={settings.trimMode}
              onChange={(e) => onChange({ trimMode: e.target.value as TrimMode })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
            >
              <option value="FastCopy">Fast Copy (Instant, -c copy)</option>
              <option value="PreciseEncode">Precise Re-encode (libx264)</option>
            </select>
          </div>
        </div>
      )}

      {settings.activeTab === 'Join' && (
        <div className="space-y-2">
          <label className="block text-xs font-medium">Merged Output Filename</label>
          <input
            type="text"
            value={settings.joinOutputName}
            onChange={(e) => onChange({ joinOutputName: e.target.value })}
            className="w-full max-w-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
          />
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Add 2+ compatible files to the queue; they will be merged losslessly via FFmpeg concat demuxer.
          </p>
        </div>
      )}

      {settings.activeTab === 'Tools' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['Transform', 'Transform'],
                ['AudioTrack', 'Audio Track'],
                ['GifThumbnail', 'GIF / Thumbnail'],
                ['AudioFilters', 'Audio Filters'],
              ] as [ToolSubCategory, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => onChange({ activeTool: id })}
                className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  settings.activeTool === id
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {settings.activeTool === 'Transform' && (
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium mb-1">Rotation</label>
                <select
                  value={settings.toolRotation}
                  onChange={(e) => onChange({ toolRotation: e.target.value as Rotation })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                >
                  <option value="None">None</option>
                  <option value="Rotate90Cw">90° Clockwise</option>
                  <option value="Rotate180">180°</option>
                  <option value="Rotate270Cw">270° Clockwise</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Flip</label>
                <select
                  value={settings.toolFlip}
                  onChange={(e) => onChange({ toolFlip: e.target.value as Flip })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                >
                  <option value="None">None</option>
                  <option value="Horizontal">Horizontal</option>
                  <option value="Vertical">Vertical</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Speed</label>
                <select
                  value={settings.toolSpeed}
                  onChange={(e) => onChange({ toolSpeed: e.target.value as PlaybackSpeed })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                >
                  <option value="0.5">0.5x</option>
                  <option value="0.75">0.75x</option>
                  <option value="1.0">1.0x (Normal)</option>
                  <option value="1.25">1.25x</option>
                  <option value="1.5">1.5x</option>
                  <option value="2.0">2.0x</option>
                </select>
              </div>
            </div>
          )}

          {settings.activeTool === 'AudioTrack' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium mb-1">Action</label>
                <select
                  value={settings.toolAudioAction}
                  onChange={(e) => onChange({ toolAudioAction: e.target.value as AudioTrackAction })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                >
                  <option value="Remove">Remove Audio (-an)</option>
                  <option value="Replace">Replace Audio Track</option>
                </select>
              </div>
              {settings.toolAudioAction === 'Replace' && (
                <div>
                  <label className="block text-xs font-medium mb-1">Replacement Audio File</label>
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={(e) => onAuxAudioChange(e.target.files?.[0] ?? null)}
                    className="block w-full text-xs"
                  />
                  {auxAudioFile && (
                    <p className="text-[11px] text-emerald-500 mt-1">Selected: {auxAudioFile.name}</p>
                  )}
                </div>
              )}
            </div>
          )}

          {settings.activeTool === 'GifThumbnail' && (
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium mb-1">Mode</label>
                <select
                  value={settings.toolGifMode}
                  onChange={(e) => onChange({ toolGifMode: e.target.value as GifThumbnailMode })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                >
                  <option value="Gif">Animated GIF</option>
                  <option value="Thumbnail">PNG Thumbnail</option>
                </select>
              </div>
              {settings.toolGifMode === 'Gif' ? (
                <>
                  <div>
                    <label className="block text-xs font-medium mb-1">FPS</label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={settings.toolGifFps}
                      onChange={(e) => onChange({ toolGifFps: Number(e.target.value) || 15 })}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Width (px)</label>
                    <input
                      type="number"
                      min={120}
                      max={1920}
                      value={settings.toolGifWidth}
                      onChange={(e) => onChange({ toolGifWidth: Number(e.target.value) || 480 })}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                    />
                  </div>
                </>
              ) : (
                <div>
                  <label className="block text-xs font-medium mb-1">Timestamp</label>
                  <input
                    type="text"
                    value={settings.toolThumbnailTime}
                    onChange={(e) => onChange({ toolThumbnailTime: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </div>
              )}
            </div>
          )}

          {settings.activeTool === 'AudioFilters' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium mb-1">Filter</label>
                <select
                  value={settings.toolAudioFilterAction}
                  onChange={(e) =>
                    onChange({ toolAudioFilterAction: e.target.value as AudioFilterAction })
                  }
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                >
                  <option value="Volume">Adjust Volume</option>
                  <option value="Normalize">Loudness Normalize (EBU R128)</option>
                  <option value="Fade">Fade In / Fade Out</option>
                </select>
              </div>
              {settings.toolAudioFilterAction === 'Volume' && (
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Volume Multiplier ({settings.toolVolumeFactor.toFixed(1)}x)
                  </label>
                  <input
                    type="range"
                    min={0.2}
                    max={3.0}
                    step={0.1}
                    value={settings.toolVolumeFactor}
                    onChange={(e) => onChange({ toolVolumeFactor: parseFloat(e.target.value) })}
                    className="w-full"
                  />
                </div>
              )}
              {settings.toolAudioFilterAction === 'Fade' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">Fade In (sec)</label>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      step={0.5}
                      value={settings.toolFadeInSecs}
                      onChange={(e) =>
                        onChange({ toolFadeInSecs: Math.max(0, parseFloat(e.target.value) || 0) })
                      }
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Fade Out (sec)</label>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      step={0.5}
                      value={settings.toolFadeOutSecs}
                      onChange={(e) =>
                        onChange({ toolFadeOutSecs: Math.max(0, parseFloat(e.target.value) || 0) })
                      }
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {settings.activeTab !== 'Join' && (
        <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          <label className="block text-xs font-medium mb-1">
            Output File Name <span className="text-slate-400 font-normal">(optional)</span>
          </label>
          <input
            type="text"
            value={settings.customOutputName}
            onChange={(e) => onChange({ customOutputName: e.target.value })}
            placeholder="Auto (uses original file name)"
            className="w-full max-w-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
          />
        </div>
      )}
    </div>
  );
}
