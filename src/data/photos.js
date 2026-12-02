import { getImage } from 'astro:assets';

const LIGHTBOX_LONG_EDGE = 2000;

// The large version of a photo that the full-screen viewer opens.
export async function getLightboxImage(photo) {
  const scale = Math.min(1, LIGHTBOX_LONG_EDGE / Math.max(photo.width, photo.height));
  const width = Math.round(photo.width * scale);
  const height = Math.round(photo.height * scale);
  const image = await getImage({ src: photo, width, height, format: 'webp', quality: 80 });
  return { src: image.src, width, height };
}
