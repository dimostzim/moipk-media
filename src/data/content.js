// Reads the editable content in content/ for the pages.
import { getCollection, getEntry } from 'astro:content';

const HOME_PREVIEW_PHOTOS = 4;

// Visible categories in the order set in the editor. `slug` is the folder name and the page address.
export async function getCategories() {
  const entries = await getCollection('categories', (entry) => !entry.data.hidden);
  return entries
    .sort((a, b) => (a.data.order ?? Infinity) - (b.data.order ?? Infinity))
    .map((entry) => ({
      slug: entry.id,
      ...entry.data,
      homePhotos: entry.data.home_photos?.length ? entry.data.home_photos : pickSpread(entry.data.photos, HOME_PREVIEW_PHOTOS),
    }));
}

// The content of one home-page section: 'home', 'films', 'about' or 'contact'.
export async function getPage(name) {
  const entry = await getEntry(name, name);
  if (!entry) throw new Error(`Missing content/pages/${name}/index.yml`);
  return entry.data;
}

// `count` photos taken at even intervals, so a preview covers the whole list.
function pickSpread(photos, count) {
  const picked = Math.min(count, photos.length);
  return Array.from({ length: picked }, (_, index) => photos[Math.floor((index * photos.length) / picked)]);
}
