// public/uploads/gallery 의 사진을 웹용으로 줄입니다 (sharp 사용).
// 결과: public/generated/gallery/<내용 해시>/thumb.webp (목록용), large.webp (크게 보기용) + manifest.json
// - 휴대폰 사진의 회전 정보를 반영하고, 촬영 위치 등 메타데이터는 지웁니다.
// - 사진 찍은 날짜(EXIF)를 읽어 두어, 날짜를 비워 둔 앨범의 날짜로 씁니다.
// - 이미 변환된 사진은 건너뜁니다 (CI에서는 캐시로 보관).
//
//   node scripts/gallery-images.mjs              변환
//   node scripts/gallery-images.mjs --prune-dist 빌드 결과(dist)에서 변환된 원본 사진을 빼서 배포 용량을 줄임
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import exifReader from 'exif-reader';
import { GALLERY_SRC, GALLERY_OUT, MANIFEST } from '../src/lib/gallery.mjs';

const EXT = /\.(jpe?g|png|webp|avif|tiff?)$/i;
const THUMB_W = 640;
const LARGE_MAX = 1920;

/** 사진 찍은 날짜 'YYYY-MM-DD' (EXIF 시각은 찍은 곳의 현지 시각이므로 그대로 씁니다). 없으면 null */
async function takenDate(file) {
  try {
    const { exif } = await sharp(file).metadata();
    if (!exif) return null;
    const e = exifReader(exif);
    const d = e.Photo?.DateTimeOriginal ?? e.Photo?.DateTimeDigitized ?? e.Image?.DateTime;
    return d instanceof Date && !isNaN(d) && d.getUTCFullYear() > 1990 ? d.toISOString().slice(0, 10) : null;
  } catch {
    return null;
  }
}

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    return d.isDirectory() ? walk(p) : [p];
  });
}

const files = walk(GALLERY_SRC);
const webPath = (file) => '/' + path.relative('public', file).split(path.sep).join('/');

if (process.argv.includes('--prune-dist')) {
  let manifest = {};
  try {
    manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
  } catch {}
  let removed = 0;
  for (const src of Object.keys(manifest)) {
    const f = path.join('dist', src);
    if (fs.existsSync(f)) {
      fs.unlinkSync(f);
      removed++;
    }
  }
  fs.rmSync(path.join('dist', 'generated', 'gallery', 'manifest.json'), { force: true });
  console.log(`[gallery] 배포본에서 원본 사진 ${removed}개 제외 (줄인 사진만 배포)`);
  process.exit(0);
}

const manifest = {};
const keep = new Set();
let made = 0;
for (const file of files) {
  if (path.basename(file).startsWith('.')) continue;
  if (!EXT.test(file)) {
    console.warn(`[gallery] 지원하지 않는 형식이라 건너뜀: ${file} (jpg, png, webp로 올려 주세요)`);
    continue;
  }
  const key = createHash('sha1').update(fs.readFileSync(file)).digest('hex').slice(0, 16);
  const out = path.join(GALLERY_OUT, key);
  const metaFile = path.join(out, 'meta.json');
  keep.add(key);
  try {
    if (!fs.existsSync(metaFile)) {
      fs.mkdirSync(out, { recursive: true });
      const large = await sharp(file)
        .rotate()
        .resize({ width: LARGE_MAX, height: LARGE_MAX, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 80 })
        .toFile(path.join(out, 'large.webp'));
      await sharp(file)
        .rotate()
        .resize({ width: THUMB_W, withoutEnlargement: true })
        .webp({ quality: 72 })
        .toFile(path.join(out, 'thumb.webp'));
      fs.writeFileSync(metaFile, JSON.stringify({ width: large.width, height: large.height, taken: await takenDate(file) }));
      made++;
    }
    let meta = JSON.parse(fs.readFileSync(metaFile, 'utf8'));
    if (!('taken' in meta)) {
      meta = { ...meta, taken: await takenDate(file) };
      fs.writeFileSync(metaFile, JSON.stringify(meta));
    }
    manifest[webPath(file)] = { key, ...meta };
  } catch (err) {
    console.warn(`[gallery] ${file} 변환 실패: ${err.message}`);
    fs.rmSync(out, { recursive: true, force: true });
    keep.delete(key);
  }
}

// 지워진 사진의 변환본 정리
if (fs.existsSync(GALLERY_OUT)) {
  for (const d of fs.readdirSync(GALLERY_OUT, { withFileTypes: true })) {
    if (d.isDirectory() && !keep.has(d.name)) fs.rmSync(path.join(GALLERY_OUT, d.name), { recursive: true, force: true });
  }
}
fs.mkdirSync(GALLERY_OUT, { recursive: true });
fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2));
console.log(`[gallery] 사진 ${Object.keys(manifest).length}장 중 ${made}장 새로 변환`);
