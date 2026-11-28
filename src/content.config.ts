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

export const collections = { notices, bulletins, pages };
