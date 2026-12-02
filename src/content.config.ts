// Shapes of the files in content/. The editor at /admin writes these files; public/admin/config.yml lists the same fields.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Every entry is a folder holding index.yml and its images; the folder name is the entry id.
const bundles = (base: string, pattern: string) =>
  glob({ base, pattern, generateId: ({ entry }) => entry.split('/')[0] });
const page = (name: string) => bundles('./content/pages', `${name}/index.yml`);

const categories = defineCollection({
  loader: bundles('./content/categories', '*/index.yml'),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      summary: z.string(),
      // Written by the editor when categories are dragged into order; a new category has none yet.
      order: z.number().optional(),
      hidden: z.boolean().default(false),
      home_photos: z.array(image()).max(4).optional(),
      photos: z.array(image()),
    }),
});

const home = defineCollection({
  loader: page('home'),
  schema: ({ image }) => z.object({ tagline: z.string(), statement: z.string(), photos: z.array(image()).min(1).max(3) }),
});

const films = defineCollection({
  loader: page('films'),
  schema: ({ image }) =>
    z.object({
      intro: z.string(),
      films: z.array(z.object({ link: z.string(), title: z.string(), credit: z.string().optional(), thumbnail: image() })),
    }),
});

const about = defineCollection({
  loader: page('about'),
  schema: ({ image }) => z.object({ text: z.string(), photos: z.array(image()).max(3) }),
});

const contact = defineCollection({
  loader: page('contact'),
  schema: z.object({
    heading: z.string(),
    text: z.string(),
    links: z.array(z.object({ label: z.string(), icon: z.enum(['email', 'instagram', 'facebook']), link: z.string() })),
  }),
});

export const collections = { categories, home, films, about, contact };
