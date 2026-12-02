// Small versions of every photo in content/, for the editor at /admin:
// { <content folder>: { <file name>: { url, ratio } } }, where ratio is the photo's width divided by its height.
import { getImage } from 'astro:assets';

const THUMBNAIL_HEIGHT = 360;

const photos = import.meta.glob('/content/*/*/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', { eager: true, import: 'default' });

export async function GET() {
  const thumbnails = {};
  for (const [path, photo] of Object.entries(photos)) {
    const folder = path.slice(1, path.lastIndexOf('/'));
    const fileName = path.slice(path.lastIndexOf('/') + 1);
    const ratio = photo.width / photo.height;
    const thumbnail = await getImage({
      src: photo,
      width: Math.round(ratio * THUMBNAIL_HEIGHT),
      height: THUMBNAIL_HEIGHT,
      format: 'webp',
      quality: 68,
    });
    (thumbnails[folder] ??= {})[fileName] = { url: thumbnail.src, ratio: Number(ratio.toFixed(4)) };
  }
  return new Response(JSON.stringify(thumbnails), { headers: { 'Content-Type': 'application/json' } });
}
