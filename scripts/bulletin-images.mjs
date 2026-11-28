// public/uploads/bulletins/*.pdf 를 페이지별 JPG로 변환합니다 (poppler-utils의 pdftoppm 필요).
// 결과: public/generated/bulletins/<key>/page-N.jpg  (git에는 올리지 않고, CI에서는 캐시로 보관)
//
//   node scripts/bulletin-images.mjs          변환 (이미 변환된 PDF는 건너뜀)
//   node scripts/bulletin-images.mjs --check  변환할 PDF가 있는지만 확인 → GITHUB_OUTPUT에 need=true/false
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { GENERATED_DIR, bulletinKey } from '../src/lib/bulletin.mjs';

const SRC = 'public/uploads/bulletins';
const checkOnly = process.argv.includes('--check');

const pdfs = fs.existsSync(SRC) ? fs.readdirSync(SRC).filter((f) => f.toLowerCase().endsWith('.pdf')) : [];
const outDirOf = (file) => path.join(GENERATED_DIR, bulletinKey(`/uploads/bulletins/${file}`));
const done = (dir) => fs.existsSync(dir) && fs.readdirSync(dir).some((f) => f.endsWith('.jpg'));
const pending = pdfs.filter((f) => !done(outDirOf(f)));

if (checkOnly) {
  console.log(`[bulletin] PDF ${pdfs.length}개, 새로 변환할 PDF ${pending.length}개`);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `need=${pending.length > 0}\n`);
  process.exit(0);
}

// 삭제된 PDF의 이미지 정리 (캐시에 남아 있던 것)
if (fs.existsSync(GENERATED_DIR)) {
  const keep = new Set(pdfs.map((f) => path.basename(outDirOf(f))));
  for (const dir of fs.readdirSync(GENERATED_DIR)) {
    if (!keep.has(dir)) fs.rmSync(path.join(GENERATED_DIR, dir), { recursive: true, force: true });
  }
}

if (pending.length === 0) {
  console.log(`[bulletin] PDF ${pdfs.length}개, 새로 변환할 PDF 없음`);
  process.exit(0);
}

try {
  execFileSync('pdftoppm', ['-v'], { stdio: 'ignore' });
} catch {
  console.warn('[bulletin] pdftoppm이 없어 이미지 변환을 건너뜁니다. 해당 주보는 PDF로만 표시됩니다.');
  process.exit(0);
}

let made = 0;
for (const file of pending) {
  const outDir = outDirOf(file);
  fs.mkdirSync(outDir, { recursive: true });
  try {
    execFileSync('pdftoppm', ['-jpeg', '-jpegopt', 'quality=82', '-r', '130', path.join(SRC, file), path.join(outDir, 'page')]);
    made++;
  } catch (err) {
    console.warn(`[bulletin] ${file} 변환 실패: ${err.message}`);
  }
}
console.log(`[bulletin] PDF ${pdfs.length}개 중 ${made}개 새로 변환`);
