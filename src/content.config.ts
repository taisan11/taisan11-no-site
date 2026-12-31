import { defineCollection } from 'astro:content';
import {z} from "astro/zod"
import { glob } from 'astro/loaders';
import { zennApiLoader } from './lib/zenn-loader';
import { sizuApiLoader } from './lib/sizu-loader';

const blog = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/blog" }),
  schema: z.object({
    title: z.string().min(2).max(100).optional(),
    date: z
      .preprocess((arg) => (typeof arg === "string" ? new Date(arg) : arg), z.date())
      .optional(),
    description: z.string().max(300).optional(),
    isListed:z.boolean().default(true)
  }),
});

const zenn = defineCollection({
  loader: zennApiLoader(),
  schema: z.object({
    title: z.string(),
    description: z.string().nullable().optional(),
    link: z.string().url(),
    url: z.string().url(),
    pubDate: z.coerce.date().nullable().optional(),
    published: z.coerce.date().nullable().optional(),
    updated: z.coerce.date().nullable().optional(),
    emoji: z.string().optional(),
    articleType: z.string().optional(),
  }),
});

const sizu = defineCollection({
  loader: sizuApiLoader(),
  schema: z.object({
    title: z.string(),
    description: z.string().max(300).nullable().optional(),
    link: z.string().url(),
    url: z.string().url(),
    pubDate: z.coerce.date().nullable().optional(),
    published: z.coerce.date().nullable().optional(),
    updated: z.coerce.date().nullable().optional(),
    bodyCharacterCount: z.number().optional(),
  }),
});

export const collections = { blog,zenn,sizu };
