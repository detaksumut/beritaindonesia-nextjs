// scripts/copy-images-2026.mjs
// Copy gambar 2026 (bukan thumbnail) dari backup ke public/uploads/2026
// Usage: node scripts/copy-images-2026.mjs

import { readdirSync, mkdirSync, copyFileSync, statSync } from 'fs';
import path from 'path';

const SRC = 'D:/DMIGRASI-VERCELberitaindonesia.news/website-files/domains/beritaindonesia.news/public_html/wp-content/uploads/2026';
const DEST = 'public/uploads/2026';

// Regex untuk mendeteksi thumbnail WordPress: photo-300x200.jpg
const THUMB_RE = /-\d+x\d+\.(jpg|jpeg|png|webp|gif)$/i;

let copied = 0, skipped = 0, total = 0;

function walkDir(srcDir, destDir) {
  mkdirSync(destDir, { recursive: true });
  for (const entry of readdirSync(srcDir)) {
    const srcPath = path.join(srcDir, entry);
    const destPath = path.join(destDir, entry);
    const stat = statSync(srcPath);
    if (stat.isDirectory()) {
      walkDir(srcPath, destPath);
    } else {
      total++;
      if (THUMB_RE.test(entry)) {
        skipped++;
      } else {
        try {
          copyFileSync(srcPath, destPath);
          copied++;
          if (copied % 10 === 0) process.stdout.write(`\r  Copied: ${copied} files...`);
        } catch (e) {
          console.error('\nError copying', entry, ':', e.message);
        }
      }
    }
  }
}

console.log(`📂 Source: ${SRC}`);
console.log(`📁 Dest:   ${DEST}`);
console.log('🔄 Copying original images (excluding thumbnails)...\n');

walkDir(SRC, DEST);

console.log(`\n\n✅ Done!`);
console.log(`   Total files: ${total}`);
console.log(`   Copied:      ${copied} original images`);
console.log(`   Skipped:     ${skipped} thumbnails`);
console.log(`\n📌 Images available at /uploads/2026/MM/filename.jpg`);
