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

/** @returns {{ src: string, thumb: string, large: string, width?: number, height?: number, taken?: string | null }} (base 제외 경로) */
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
    taken: m.taken,
  };
}

/**
 * 앨범 날짜: 직접 넣은 날짜 → 사진 찍은 날짜 중 가장 이른 날 → 앨범을 만든 날(파일 이름) 순으로 정합니다.
 * @param {{ id: string, data: { date?: Date | null, photos: string[] } }} album
 */
export function albumDate(album) {
  if (album.data.date) return album.data.date;
  const taken = album.data.photos
    .map((p) => galleryPhoto(p).taken)
    .filter(Boolean)
    .sort()[0];
  if (taken) return new Date(`${taken}T00:00:00+09:00`);
  const m = album.id.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (m) return new Date(`${m[1]}-${m[2]}-${m[3]}T00:00:00+09:00`);
  return new Date();
}
