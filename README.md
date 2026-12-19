# 순복음중부교회 홈페이지

기독교대한하나님의성회 순복음중부교회 (JUNG BU FULL GOSPEL COMMUNITY CHURCH) 홈페이지입니다.

- 주소: https://heychs.github.io/jbfgcc
- 구성: [Astro](https://astro.build) 정적 사이트 + GitHub Pages + [Pages CMS](https://pagescms.org)
- 서버와 DB 없이 **Git 레포가 곧 저장소**입니다. 공지·주보는 CMS 편집 화면에서 올리면 레포에 커밋되고, GitHub Actions가 자동으로 다시 배포합니다.

## 구조

```
src/
  data/site.json        교회 기본정보 (교회명, 표어, 목표, 말씀, 예배시간, 유튜브, 실시간 시간대)
  data/youtube.json     유튜브 영상 목록 (빌드할 때 자동 생성)
  data/nav.ts           메뉴 (2차 메뉴는 주석)
  content/notices/      공지사항 (마크다운)
  content/bulletins/    주보 (날짜 + PDF 경로)
  content/pages/        담임목사 인사말
  pages/                화면
public/uploads/         CMS로 올린 이미지·주보 PDF
scripts/
  fetch-youtube.mjs     유튜브 영상 목록 가져오기
  bulletin-images.mjs   주보 PDF → 페이지별 JPG (pdftoppm)
.pages.yml              Pages CMS 설정
.github/workflows/deploy.yml  빌드·배포 (main 푸시, 주일 오후, 매일 아침)
```

## 처음 한 번 설정하기

1. **GitHub Pages 켜기**: 레포 Settings → Pages → Build and deployment → Source를 **GitHub Actions**로 선택합니다.
   - 무료 플랜에서는 레포가 public이어야 Pages를 쓸 수 있습니다.
2. **main 브랜치**: 배포는 `main`에 푸시될 때 실행됩니다.
3. **(선택) 유튜브 API 키**: Settings → Secrets and variables → Actions → `YOUTUBE_API_KEY`
   - 없으면 채널 RSS(최근 15개)를 씁니다.
   - 있으면 Data API로 재생목록(또는 채널 업로드) 전체를 가져와 날짜순으로 정렬하고, 1분 미만 영상(쇼츠)은 뺍니다.
   - 키는 Google Cloud Console → YouTube Data API v3 사용 설정 → 사용자 인증 정보 → API 키에서 발급합니다. 하루 무료 할당량 안에서 충분히 동작합니다.
   - **일부 공개 영상**은 채널 업로드 목록과 RSS에 나오지 않습니다. 예배 영상을 재생목록에 모으고 `site.json`의 `youtube.playlistId`(또는 CMS → 교회 기본정보 → 유튜브)에 재생목록 ID(`PL…`)를 넣으세요.
4. **Pages CMS 연결**: https://app.pagescms.org 에 GitHub로 로그인한 뒤 이 레포와 `main` 브랜치를 선택합니다.

## 매주 할 일

- **주보**: 한글에서 PDF로 저장 → Pages CMS → 금주의 주보 → 새로 만들기 → 날짜 지정 + PDF 업로드 → 저장
  - 배포할 때 PDF가 페이지별 이미지로 자동 변환되어 휴대폰에서도 바로 보입니다.
- **공지사항**: Pages CMS → 공지사항 → 새로 만들기 (상단 고정 가능)
- **설교 영상**: 따로 할 일 없음. 주일 12:40·13:40과 매일 06:10(한국 시간)에 유튜브에서 자동으로 갱신됩니다. 바로 반영하려면 Actions → Deploy to GitHub Pages → Run workflow를 누르면 됩니다.

## 실시간 예배

- `site.json`의 `live.windows`(기본: 주일 10:50~13:30, 한국 시간. Pages CMS에서 바꿀 수 있음) 동안 메인과 실시간 예배 페이지에 채널의 현재 생방송이 삽입됩니다(`youtube.com/embed/live_stream?channel=…`).
- 예약하지 않고 바로 송출해도 영상 ID 없이 동작합니다. 헤더 버튼은 `LIVE`로 바뀝니다.
- 이 자동 찾기는 **공개** 방송만 잡습니다. 일부 공개로 송출할 때는 Pages CMS → 교회 기본정보 → 실시간 예배 → **방송 링크**에 유튜브 공유 링크를 붙여넣으면 그 영상이 대신 나옵니다(저장 후 1~2분 뒤 반영).
  - 빌드 때 이미 끝난 방송으로 확인된 링크는 자동으로 무시되므로, 지난주 링크를 지우지 않아도 됩니다(`YOUTUBE_API_KEY` 필요).
- 그 외 시간에는 최근 예배 영상과 다음 실시간 예배 안내를 보여줍니다.
- 테스트: 주소 뒤에 `?live=1`(강제 생방송 화면) 또는 `?live=0`을 붙이면 됩니다.

## 로컬 개발

```bash
npm install
npm run dev        # http://localhost:4321/jbfgcc/
npm run build      # 유튜브 목록 + 주보 이미지 생성 후 빌드 (pdftoppm 필요: brew install poppler)
```

## 별도 도메인으로 옮길 때

`astro.config.mjs`의 `SITE`를 새 도메인으로, `BASE`를 `'/'`로 바꾸고, Settings → Pages → Custom domain을 설정합니다.

## 2차 과제

연혁, 섬기는 사람들, 경건의 시간(맥체인), 사진 갤러리, 새가족(처음 오신 분, 등록, 기도 요청, 헌금 안내). 메뉴는 `src/data/nav.ts`에 주석으로 남겨 두었습니다.

## 사진 갤러리

> 현재 **비공개**입니다. `src/lib/gallery.mjs`의 `GALLERY_ENABLED`를 `true`로 바꾸면 메뉴와 페이지가 다시 열립니다. 비공개 동안에도 Pages CMS에서 앨범을 올려 둘 수 있습니다.

- Pages CMS → **사진 갤러리**에서 앨범을 만들고 사진을 추가합니다. 첫 번째 사진이 앨범 표지가 됩니다.
- 제목과 날짜는 비워 둬도 되고, 비워 둔 것은 화면에 나오지 않습니다. 앨범 순서는 날짜(없으면 앨범을 만든 시각) 기준 최신순입니다.
- 사진은 `public/uploads/gallery`에 원본으로 저장되고, 빌드 때 `scripts/gallery-images.mjs`가 sharp로 줄인 사진(목록용 640px, 크게 보기용 최대 1920px, webp)을 만듭니다.
  - 휴대폰 사진의 회전 정보를 반영하고 촬영 위치 등 메타데이터는 지웁니다.
  - 변환 결과는 Actions 캐시에 보관해 새 사진만 변환합니다.
  - 배포본에서는 원본을 빼고 줄인 사진만 올립니다(`postbuild`). 단, 원본은 레포에 그대로 남으므로 공개 레포라면 원본의 위치 정보가 보일 수 있습니다.
- 형식은 jpg, png, webp만 지원합니다. 아이폰 HEIC 사진은 '가장 호환성 높은 형식'으로 바꿔 올려 주세요.
