// @ts-check
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import rehypeBase from './src/lib/rehype-base.mjs';

// GitHub Pages 기본 주소: https://heychs.github.io/jbfgcc
// 나중에 별도 도메인을 연결하면 site를 그 도메인으로, BASE를 '/'로 바꾸면 됩니다.
const SITE = 'https://heychs.github.io';
const BASE = '/jbfgcc';

export default defineConfig({
  site: SITE,
  base: BASE,
  trailingSlash: 'ignore',
  markdown: {
    // CMS가 본문에 넣는 /uploads/... 경로 앞에 BASE를 붙여 줍니다.
    processor: unified({ rehypePlugins: [[rehypeBase, { base: BASE }]] }),
  },
});
