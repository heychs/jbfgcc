// 주보 PDF → 페이지 이미지 경로 계산 (scripts/bulletin-images.mjs와 페이지가 같이 씁니다)
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const GENERATED_DIR = 'public/generated/bulletins';

const normalize = (pdfPath) => decodeURI(pdfPath).replace(/^\/+/, '').replace(/^public\//, '');

/** PDF 경로(/uploads/bulletins/x.pdf)로부터 이미지 폴더 이름을 만듭니다. 한글 파일명도 안전하게 처리합니다. */
export function bulletinKey(pdfPath) {
  return createHash('sha1').update(normalize(pdfPath)).digest('hex').slice(0, 12);
}

/** 생성된 페이지 이미지 경로 목록 (base 제외, 예: /generated/bulletins/abc/page-1.jpg) */
export function bulletinImages(pdfPath) {
  if (!pdfPath) return [];
  const key = bulletinKey(pdfPath);
  const dir = path.join(process.cwd(), GENERATED_DIR, key);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.jpg'))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .map((f) => `/generated/bulletins/${key}/${f}`);
}
