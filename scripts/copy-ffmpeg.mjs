import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'node_modules', '@ffmpeg', 'core-mt', 'dist', 'esm');
const destDir = path.join(rootDir, 'public', 'ffmpeg');

if (!fs.existsSync(srcDir)) {
  console.log('[copy-ffmpeg] @ffmpeg/core-mt not installed yet, skipping.');
  process.exit(0);
}

fs.mkdirSync(destDir, { recursive: true });

for (const file of ['ffmpeg-core.js', 'ffmpeg-core.wasm', 'ffmpeg-core.worker.js']) {
  const src = path.join(srcDir, file);
  const dest = path.join(destDir, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    console.log(`[copy-ffmpeg] Copied ${file} -> public/ffmpeg/${file}`);
  }
}
