// 사진 갤러리: 원본 사진 경로 → 빌드 때 만든 작은 사진(목록용)·큰 사진(크게 보기용) 경로
// scripts/gallery-images.mjs가 만든 manifest.json을 읽습니다. 아직 변환되지 않은 사진은 원본을 그대로 씁니다.
import fs from 'node:fs';
import path from 'node:path';

export const GALLERY_SRC = 'public/uploads/gallery';
export const GALLERY_OUT = 'public/generated/gallery';
export const MANIFEST = path.join(GALLERY_OUT, 'manifest.json');

/** '/uploads/gallery/a b.jpg', 'uploads/gallery/a%20b.jpg' 등을 '/uploads/gallery/a b.jpg' 꼴로 맞춥니다. */
export function normalizePhoto(p = '') {
  let s = String(p).trim();
  try {
    s = decodeURI(s);
  } catch {}
  return '/' + s.replace(/^\/+/, '').replace(/^public\//, '');
}

let cache;
function manifest() {
  if (cache) return cache;
  try {
    cache = JSON.parse(fs.readFileSync(path.join(process.cwd(), MANIFEST), 'utf8'));
  } catch {
    cache = {};
  }
  return cache;
}

/** @returns {{ src: string, thumb: string, large: string, width?: number, height?: number }} (base 제외 경로) */
export function galleryPhoto(p) {
  const src = normalizePhoto(p);
  const m = manifest()[src];
  if (!m) return { src, thumb: src, large: src };
  return {
    src,
    thumb: `/generated/gallery/${m.key}/thumb.webp`,
    large: `/generated/gallery/${m.key}/large.webp`,
    width: m.width,
    height: m.height,
  };
}
