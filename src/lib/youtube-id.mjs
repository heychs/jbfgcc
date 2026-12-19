// 유튜브 링크(또는 영상 ID)에서 11자리 영상 ID를 뽑습니다. 못 찾으면 ''.
// 지원: youtu.be/ID, youtube.com/watch?v=ID, youtube.com/live/ID, /embed/ID, /shorts/ID, ID 단독
export function youtubeId(input = '') {
  const s = String(input).trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  let u;
  try {
    u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
  } catch {
    return '';
  }
  const host = u.hostname.replace(/^(www|m|music)\./, '');
  if (host === 'youtu.be') return u.pathname.split('/')[1]?.match(/^[\w-]{11}$/)?.[0] ?? '';
  if (host !== 'youtube.com' && host !== 'youtube-nocookie.com') return '';
  const v = u.searchParams.get('v');
  if (v && /^[\w-]{11}$/.test(v)) return v;
  return u.pathname.match(/^\/(?:live|embed|shorts|v)\/([\w-]{11})/)?.[1] ?? '';
}
