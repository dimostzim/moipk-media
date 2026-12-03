// Shapes of the files in content/. The editor at /admin writes these files; src/admin/schema.js lists the same fields.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { CONTACT_ICONS } from './data/contact-icons.js';

// Every entry is a folder holding index.yml and its images; the folder name is the entry id.
const bundles = (base: string, pattern: string) =>
  glob({ base, pattern, generateId: ({ entry }) => entry.split('/')[0] });
const page = (name: string) => bundles('./content/pages', `${name}/index.yml`);

const categories = defineCollection({
  loader: bundles('./content/categories', '*/index.yml'),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string().default(''),
      // Written by the editor when categories are dragged into order; a new category has none yet.
      order: z.number().optional(),
      hidden: z.boolean().default(false),
      cover: image().optional(),
      cover_mobile: image().optional(),
      photos: z.array(image()).min(1),
    }),
});

const home = defineCollection({
  loader: page('home'),
  schema: ({ image }) =>
    z.object({
      tagline: z.string(),
      hero_photo: image(),
      hero_photo_mobile: image().optional(),
      intro_heading: z.string(),
      intro_text: z.string(),
      intro_photo: image(),
      intro_photo_mobile: image().optional(),
      portfolio_label: z.string(),
      narrative_heading: z.string(),
      narrative_text: z.string(),
      narrative_photo: image(),
      narrative_photo_mobile: image().optional(),
      narrative_photo_position: z.coerce.number().min(0).max(100).default(50),
      closing_heading: z.string(),
    }),
});

const photography = defineCollection({
  loader: page('photography'),
  schema: z.object({ heading: z.string(), text: z.string() }),
});

const videography = defineCollection({
  loader: page('videography'),
  schema: ({ image }) =>
    z.object({
      heading: z.string(),
      intro: z.string(),
      films: z.array(z.object({ link: z.string(), title: z.string(), thumbnail: image() })),
    }),
});

const about = defineCollection({
  loader: page('about'),
  schema: ({ image }) => z.object({ heading: z.string(), text: z.string(), photos: z.array(image()).max(3) }),
});

const contact = defineCollection({
  loader: page('contact'),
  schema: ({ image }) =>
    z.object({
      heading: z.string(),
      text: z.string(),
      photo: image().optional(),
      links: z.array(z.object({ label: z.string(), icon: z.enum(Object.keys(CONTACT_ICONS) as [string, ...string[]]), link: z.string() })),
    }),
});

export const collections = { categories, home, photography, videography, about, contact };
