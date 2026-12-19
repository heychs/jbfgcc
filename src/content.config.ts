import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const notices = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/notices' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    pinned: z.boolean().optional().default(false),
  }),
});

const bulletins = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/bulletins' }),
  schema: z.object({
    title: z.string().optional(),
    date: z.coerce.date(),
    pdf: z.string(),
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    photo: z.string().optional(),
    career: z.array(z.string()).optional(),
  }),
});

const gallery = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/gallery' }),
  schema: z.object({
    // 제목·날짜는 비워 둘 수 있습니다 (src/lib/gallery.mjs의 albumDate 참고)
    title: z.string().nullish(),
    date: z.preprocess((v) => (v === '' || v == null ? undefined : v), z.coerce.date().optional()),
    // 빈 칸·중복은 걸러냅니다
    photos: z
      .array(z.string().nullish())
      .nullish()
      .transform((a) => [...new Set((a ?? []).filter((p): p is string => Boolean(p?.trim())))]),
  }),
});

export const collections = { notices, bulletins, pages, gallery };
