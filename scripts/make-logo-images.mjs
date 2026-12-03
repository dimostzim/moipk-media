// Makes the logo images the site uses from src/assets/logo/emblem-source.svg:
// mark.png (the logo in the header), the browser icons and the image that apps show beside a shared link.
// Run with `npm run logo` after the logo changes.
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

const SOURCE = new URL('../src/assets/logo/emblem-source.svg', import.meta.url);
// Width in pixels of each image. The mark is three times its size on screen, for sharp display on phones.
const IMAGES = {
  '../src/assets/logo/mark.png': 132,
  '../public/favicon.png': 96,
  '../public/apple-touch-icon.png': 180,
};

// The image for shared links: the logo with a margin on the light page colour, because apps fill the
// see-through corners of the round logo with a colour of their own, often black.
const SHARE_IMAGE = { path: '../public/share-image.png', size: 1200, margin: 60, background: '#f9f8f6' };

const source = await readFile(SOURCE);
for (const [path, size] of Object.entries(IMAGES)) {
  await sharp(source).resize(size).png().toFile(new URL(path, import.meta.url).pathname);
}

const { path, size, margin, background } = SHARE_IMAGE;
await sharp(source)
  .resize(size - 2 * margin)
  .extend({ top: margin, bottom: margin, left: margin, right: margin, background })
  .flatten({ background })
  .png()
  .toFile(new URL(path, import.meta.url).pathname);
