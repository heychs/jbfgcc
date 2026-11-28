const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** 사이트 내부 경로에 base(/jbfgcc)를 붙입니다. 외부 링크는 그대로 둡니다. */
export function url(path = '/'): string {
  if (/^([a-z]+:|\/\/|#)/i.test(path)) return path;
  return base + (path.startsWith('/') ? path : '/' + path);
}

/** 현재 경로가 메뉴 항목에 해당하는지 */
export function isActive(current: string, href: string): boolean {
  const strip = (p: string) => p.replace(base, '').replace(/\/$/, '') || '/';
  const c = strip(current);
  const h = strip(url(href));
  return h === '/' ? c === '/' : c === h || c.startsWith(h + '/');
}

const dateFmt = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
});
const shortFmt = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export const formatDate = (d: Date | string) => dateFmt.format(new Date(d));
export const formatShortDate = (d: Date | string) => shortFmt.format(new Date(d)).replace(/\.\s?/g, '.').replace(/\.$/, '');

/** 현재 페이지와 정확히 같은 경로인지 */
export function isCurrent(current: string, href: string): boolean {
  const norm = (p: string) => p.replace(/\/$/, '') || '/';
  return norm(current) === norm(url(href));
}
