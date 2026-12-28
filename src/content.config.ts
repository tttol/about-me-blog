import { relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineCollection } from 'astro:content';
import { glob, type Loader } from 'astro/loaders';
import { z } from 'astro/zod';
import dates from './data/pubDate.json';
import tags from './data/tags.json';
import { publicationDate } from './utils/publication-date.mjs';

const base = './src/content/blog/';
const posts = glob({ base, pattern: '**/*.{md,mdx}' });
const dateSchema = z.union([
  z.iso.date(),
  z.iso.datetime({ offset: true }).endsWith('+09:00'),
]);
const publicationDates = new Map(Object.entries(z.record(z.string(), dateSchema).parse(dates)));

const tagSchema = z.array(z.string().trim().min(1));
const postTags = new Map(Object.entries(z.record(z.string(), tagSchema).parse(tags)));

/** Join dates and tags by relative file path before Astro validates and caches each post. */
const blogLoader: Loader = {
  ...posts,
  async load(context): Promise<void> {
    const directory = fileURLToPath(new URL(base, context.config.root));
    const previewDate = import.meta.env.DEV ? publicationDate(new Date()) : undefined;
    const metadata = context.generateDigest({ dates, tags, previewDate });

    await posts.load({
      ...context,
      generateDigest: contents => context.generateDigest({ contents, metadata }),
      parseData(entry) {
        if (!entry.filePath) throw new Error(`Missing file path for ${entry.id}`);
        const path = relative(directory, entry.filePath).split(sep).join('/');
        const key = path.replace(/\.mdx?$/, '');
        const pubDate = publicationDates.get(key) ?? previewDate;
        if (!pubDate) throw new Error(`Missing publication date for ${key} in pubDate.json`);
        return context.parseData({
          ...entry,
          data: { ...entry.data, pubDate, tags: postTags.get(key) ?? [] },
        });
      },
    });
  },
};

const blog = defineCollection({
  loader: blogLoader,
  schema: ({ image }) => z.object({
    title: z.string(),
    description: z.string(),
    pubDate: dateSchema,
    tags: tagSchema,
    updatedDate: z.string().optional(),
    heroImage: image().optional(),
  }),
});

export const collections = { blog };
