// 유튜브 채널의 최근 영상을 받아 src/data/youtube.json에 저장합니다. (빌드 직전에 실행)
// - YOUTUBE_API_KEY가 있으면 YouTube Data API v3 (재생목록 전체를 받아 날짜순 정렬, 영상 길이 포함)
// - 없으면 채널 RSS 피드 (API 키 불필요, 최근 15개)
// 실패하면 기존 파일을 그대로 두고 빌드를 계속합니다.
import fs from 'node:fs';
import path from 'node:path';
import { youtubeId } from '../src/lib/youtube-id.mjs';

const site = JSON.parse(fs.readFileSync('src/data/site.json', 'utf8'));
const CHANNEL_ID = site.youtube.channelId;
// 재생목록 ID가 있으면 그 재생목록을, 없으면 채널 업로드 목록을 가져옵니다.
// 일부 공개(unlisted) 영상은 채널 업로드 목록/RSS에 나오지 않으므로 재생목록을 써야 합니다.
const PLAYLIST_ID = site.youtube.playlistId?.trim() || '';
const OUT = path.join('src/data/youtube.json');
// 재생목록은 '재생목록 순서'로 내려오므로(오래된 영상이 앞일 수 있음) 끝까지 받은 뒤 날짜로 정렬합니다.
const MAX_PAGES = 100; // 안전장치: 50개 × 100쪽 = 5,000개
const MIN_SECONDS = 60; // 이보다 짧은 영상(쇼츠 등)은 제외
// CMS에 붙여넣은 이번 주 방송 링크 (일부 공개 방송용)
const LIVE_LINK_ID = youtubeId(site.live?.url);

const decode = (s) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));

function parseDuration(iso = '') {
  const m = iso.match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return 0;
  const [, d = 0, h = 0, mi = 0, s = 0] = m.map((v) => Number(v || 0));
  return d * 86400 + h * 3600 + mi * 60 + s;
}

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

async function fromApi(key) {
  const api = 'https://www.googleapis.com/youtube/v3';
  const uploads = PLAYLIST_ID || 'UU' + CHANNEL_ID.slice(2);
  const ids = [];
  let pageToken = '';
  for (let page = 0; page < MAX_PAGES; page++) {
    const data = await getJson(
      `${api}/playlistItems?part=contentDetails&maxResults=50&playlistId=${uploads}&key=${key}${pageToken ? `&pageToken=${pageToken}` : ''}`,
    );
    ids.push(...data.items.map((i) => i.contentDetails.videoId));
    if (!data.nextPageToken) break;
    pageToken = data.nextPageToken;
  }
  const videos = [];
  for (let i = 0; i < ids.length; i += 50) {
    const data = await getJson(
      `${api}/videos?part=snippet,contentDetails,liveStreamingDetails,status&id=${ids.slice(i, i + 50).join(',')}&key=${key}`,
    );
    for (const v of data.items) {
      if (v.snippet.liveBroadcastContent !== 'none') continue; // 방송 중·예정 영상 제외
      if (v.status?.privacyStatus === 'private') continue; // 공개·일부 공개만 사용
      const duration = parseDuration(v.contentDetails.duration);
      if (duration > 0 && duration < MIN_SECONDS) continue;
      const t = v.snippet.thumbnails;
      videos.push({
        id: v.id,
        title: v.snippet.title,
        published: v.liveStreamingDetails?.actualStartTime ?? v.snippet.publishedAt,
        thumbnail: (t.maxres ?? t.standard ?? t.high ?? t.medium ?? t.default).url,
        duration,
        wasLive: Boolean(v.liveStreamingDetails),
      });
    }
  }
  return videos;
}

async function fromRss() {
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?${PLAYLIST_ID ? `playlist_id=${PLAYLIST_ID}` : `channel_id=${CHANNEL_ID}`}`, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; church-site-builder/1.0)',
      Accept: 'application/atom+xml, application/xml;q=0.9, */*;q=0.8',
    },
  });
  if (!res.ok) throw new Error(`RSS ${res.status}`);
  const xml = await res.text();
  const entries = [...xml.matchAll(/<entry[\s>]([\s\S]*?)<\/entry>/g)];
  if (entries.length === 0) {
    console.warn(
      `[youtube] RSS 응답에 영상이 없습니다 (status ${res.status}, ${res.headers.get('content-type')}, ${xml.length}자): ` +
        xml.slice(0, 400).replace(/\s+/g, ' '),
    );
  }
  return entries
    .map(([, e]) => {
      const pick = (re) => e.match(re)?.[1] ?? '';
      return {
        id: pick(/<yt:videoId>([^<]+)<\/yt:videoId>/),
        title: decode(pick(/<title>([^<]*)<\/title>/)),
        published: pick(/<published>([^<]+)<\/published>/),
        thumbnail: pick(/<media:thumbnail url="([^"]+)"/),
        link: pick(/<link rel="alternate" href="([^"]+)"/),
      };
    })
    .filter((v) => v.id && !v.link.includes('/shorts/'))
    .map(({ link, ...v }) => v);
}

// 붙여넣은 방송 링크의 상태: live(방송 중) · upcoming(예정) · ended(끝남) · missing(비공개/삭제) · unknown(확인 못 함)
// 끝난 방송 링크는 다음 주에 무시되므로, 매주 링크를 지우지 않아도 지난 방송이 잘못 뜨지 않습니다.
async function liveLinkStatus(key) {
  if (!LIVE_LINK_ID) return null;
  if (!key) return { id: LIVE_LINK_ID, status: 'unknown' };
  try {
    const data = await getJson(
      `https://www.googleapis.com/youtube/v3/videos?part=snippet,liveStreamingDetails,status&id=${LIVE_LINK_ID}&key=${key}`,
    );
    const v = data.items?.[0];
    if (!v || v.status?.privacyStatus === 'private') return { id: LIVE_LINK_ID, status: 'missing' };
    const b = v.snippet.liveBroadcastContent;
    const status = b === 'live' ? 'live' : b === 'upcoming' ? 'upcoming' : 'ended';
    return { id: LIVE_LINK_ID, status };
  } catch (err) {
    console.warn(`[youtube] 방송 링크 확인 실패: ${err.message}`);
    return { id: LIVE_LINK_ID, status: 'unknown' };
  }
}

const key = process.env.YOUTUBE_API_KEY;
const liveLink = await liveLinkStatus(key);
if (liveLink) console.log(`[youtube] 방송 링크 ${liveLink.id}: ${liveLink.status}`);
const write = (data) => fs.writeFileSync(OUT, JSON.stringify({ ...data, liveLink }, null, 2) + '\n');

try {
  const source = key ? 'api' : 'rss';
  const videos = key ? await fromApi(key) : await fromRss();
  if (videos.length === 0) throw new Error(`${source}에서 영상을 하나도 받지 못했습니다`);
  videos.sort((a, b) => new Date(b.published) - new Date(a.published));
  write({ updatedAt: new Date().toISOString(), source, videos });
  const d = (v) => v.published.slice(0, 10);
  console.log(`[youtube] ${source}: ${videos.length}개 영상 저장 (최신 ${d(videos[0])}, 가장 오래된 ${d(videos.at(-1))})`);
} catch (err) {
  console.warn(`[youtube] 가져오기 실패, 기존 영상 목록을 유지합니다: ${err.message}`);
  try {
    write(JSON.parse(fs.readFileSync(OUT, 'utf8')));
  } catch {}
}
