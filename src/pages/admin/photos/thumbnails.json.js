// Small versions of every photo in content/categories/, for the grid of the "Manage photos" page:
// { <category>: { <file name>: { url, ratio } } }, where ratio is the photo's width divided by its height.
import { getImage } from 'astro:assets';

const THUMBNAIL_HEIGHT = 360;

const photos = import.meta.glob('/content/categories/*/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', { eager: true, import: 'default' });

export async function GET() {
  const thumbnails = {};
  for (const [path, photo] of Object.entries(photos)) {
    const [category, fileName] = path.split('/').slice(-2);
    const width = Math.round((photo.width / photo.height) * THUMBNAIL_HEIGHT);
    const thumbnail = await getImage({ src: photo, width, height: THUMBNAIL_HEIGHT, format: 'webp', quality: 68 });
    (thumbnails[category] ??= {})[fileName] = { url: thumbnail.src, ratio: Number((photo.width / photo.height).toFixed(4)) };
  }
  return new Response(JSON.stringify(thumbnails), { headers: { 'Content-Type': 'application/json' } });
}
