// public/uploads/bulletins/*.pdf 를 페이지별 JPG로 변환합니다 (poppler-utils의 pdftoppm 필요).
// 결과: public/generated/bulletins/<key>/page-N.jpg  (git에는 올리지 않고 빌드 때마다 생성)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { GENERATED_DIR, bulletinKey } from '../src/lib/bulletin.mjs';

const SRC = 'public/uploads/bulletins';

try {
  execFileSync('pdftoppm', ['-v'], { stdio: 'ignore' });
} catch {
  console.warn('[bulletin] pdftoppm이 없어 이미지 변환을 건너뜁니다. 주보는 PDF로만 표시됩니다.');
  process.exit(0);
}

const pdfs = fs.existsSync(SRC) ? fs.readdirSync(SRC).filter((f) => f.toLowerCase().endsWith('.pdf')) : [];
let made = 0;
for (const file of pdfs) {
  const outDir = path.join(GENERATED_DIR, bulletinKey(`/uploads/bulletins/${file}`));
  if (fs.existsSync(outDir) && fs.readdirSync(outDir).some((f) => f.endsWith('.jpg'))) continue;
  fs.mkdirSync(outDir, { recursive: true });
  try {
    execFileSync('pdftoppm', ['-jpeg', '-jpegopt', 'quality=82', '-r', '130', path.join(SRC, file), path.join(outDir, 'page')]);
    made++;
  } catch (err) {
    console.warn(`[bulletin] ${file} 변환 실패: ${err.message}`);
  }
}
console.log(`[bulletin] PDF ${pdfs.length}개 중 ${made}개 변환`);
