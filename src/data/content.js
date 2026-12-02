// Reads the editable content in content/ for the pages.
import { getCollection, getEntry } from 'astro:content';

// Visible categories in the order set in the editor. `slug` is the folder name and the page address;
// `number` is the two-digit position shown on the category's card.
export async function getCategories() {
  const entries = await getCollection('categories', (entry) => !entry.data.hidden);
  return entries
    .sort((a, b) => (a.data.order ?? Infinity) - (b.data.order ?? Infinity))
    .map((entry, index) => ({
      slug: entry.id,
      ...entry.data,
      cover: entry.data.cover ?? entry.data.photos[0],
      number: String(index + 1).padStart(2, '0'),
    }));
}

// The content of one page: 'home', 'photography', 'videography', 'about' or 'contact'.
export async function getPage(name) {
  const entry = await getEntry(name, name);
  if (!entry) throw new Error(`Missing content/pages/${name}/index.yml`);
  return entry.data;
}

// A text field holds paragraphs separated by an empty line.
export function toParagraphs(text) {
  return text.split(/\n\s*\n/).filter((paragraph) => paragraph.trim());
}
