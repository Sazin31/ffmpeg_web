import { useRef, useState } from 'react';
import { FolderOpen, UploadCloud } from 'lucide-react';

interface DropZoneProps {
  queueLength: number;
  onFilesAdded: (files: File[]) => void;
}

export function DropZone({ queueLength, onFilesAdded }: DropZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) onFilesAdded(files);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed transition-all ${
        queueLength === 0 ? 'py-10 px-6' : 'py-5 px-6'
      } ${
        isDragging
          ? 'border-blue-500 bg-blue-500/10'
          : 'border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/60 hover:border-slate-400 dark:hover:border-slate-600'
      }`}
    >
      <UploadCloud className="h-8 w-8 text-blue-500 mb-2" />
      {queueLength === 0 ? (
        <>
          <p className="text-sm font-semibold">Drag & Drop video or audio files here</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-3 text-center">
            Streamed directly from disk via WORKERFS — 1 GB+ files never upload to any server
          </p>
        </>
      ) : (
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
          Drop more files to add to the queue
        </p>
      )}

      <input
        ref={inputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          const files = e.target.files ? Array.from(e.target.files) : [];
          if (files.length > 0) onFilesAdded(files);
          e.target.value = '';
        }}
      />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-3.5 py-1.5 text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer"
      >
        <FolderOpen className="h-3.5 w-3.5" />
        Browse Files
      </button>
    </div>
  );
}
