import { GALLERY_ENABLED } from '../lib/gallery.mjs';

export interface NavItem {
  label: string;
  href: string;
  children?: { label: string; href: string }[];
}

// 2차 단계에서 열 메뉴는 주석으로 남겨 두었습니다.
export const nav: NavItem[] = [
  {
    label: '교회소개',
    href: '/about/',
    children: [
      { label: '담임목사 인사말', href: '/about/' },
      { label: '비전과 표어', href: '/about/vision/' },
      // { label: '연혁', href: '/about/history/' },
      // { label: '섬기는 사람들', href: '/about/staff/' },
      { label: '찾아오시는 길', href: '/about/location/' },
    ],
  },
  {
    label: '예배와 말씀',
    href: '/worship/',
    children: [
      { label: '예배안내', href: '/worship/' },
      { label: '실시간 예배', href: '/worship/live/' },
      { label: '온택트 예배', href: '/worship/sermons/' },
      // { label: '경건의 시간', href: '/worship/devotion/' },
    ],
  },
  {
    label: '교회소식',
    href: '/news/',
    children: [
      { label: '공지사항', href: '/news/' },
      { label: '금주의 주보', href: '/bulletin/' },
      ...(GALLERY_ENABLED ? [{ label: '사진 갤러리', href: '/gallery/' }] : []),
    ],
  },
  // {
  //   label: '새가족',
  //   href: '/newcomer/',
  //   children: [
  //     { label: '처음 오신 분께', href: '/newcomer/' },
  //     { label: '등록 안내', href: '/newcomer/register/' },
  //     { label: '기도 요청', href: '/newcomer/prayer/' },
  //     { label: '헌금 안내', href: '/newcomer/offering/' },
  //   ],
  // },
];
