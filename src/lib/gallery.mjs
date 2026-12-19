// 사진 갤러리: 원본 사진 경로 → 빌드 때 만든 작은 사진(목록용)·큰 사진(크게 보기용) 경로
// scripts/gallery-images.mjs가 만든 manifest.json을 읽습니다. 아직 변환되지 않은 사진은 원본을 그대로 씁니다.
import fs from 'node:fs';
import path from 'node:path';

// 사진 갤러리를 사이트에 공개할지 여부. false면 메뉴에서 빠지고, 배포본에서 갤러리 페이지와 사진을 모두 뺍니다.
// (Pages CMS에서 앨범을 올리는 것은 그대로 가능하므로, 미리 올려 두었다가 true로 바꾸면 바로 공개됩니다)
export const GALLERY_ENABLED = false;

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

/**
 * 앨범 정렬 순서(최신이 먼저): 날짜를 넣었으면 그 날짜, 없으면 CMS에서 앨범을 만든 시각(파일 이름).
 * 화면에 보여 주는 날짜가 아니라 순서를 정하는 데만 씁니다.
 * @param {{ id: string, data: { date?: Date | null } }} album
 */
export function albumOrder(album) {
  if (album.data.date) return album.data.date.getTime();
  const m = album.id.match(/(\d{4})-(\d{2})-(\d{2})-(\d{2})(\d{2})/);
  return m ? Date.parse(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:00+09:00`) : 0;
}
