// Makes the logo images the site uses from src/assets/logo/emblem-source.svg:
// mark.png (the logo in the header), the browser icons and the image that apps show beside a shared link.
// Run with `npm run logo` after the logo changes.
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { shareImage } from '../src/data/site.js';

const SOURCE = new URL('../src/assets/logo/emblem-source.svg', import.meta.url);
// Width in pixels of each image. The mark is three times its size on screen, for sharp display on phones.
const IMAGES = {
  '../src/assets/logo/mark.png': 132,
  '../public/favicon.png': 96,
  '../public/apple-touch-icon.png': 180,
};

// The image for shared links: the logo in the middle of the light page colour, with this margin above and
// below. Apps cut a share image that is not wide, and fill see-through parts with a colour of their own.
const SHARE_IMAGE_MARGIN = 40;
const SHARE_IMAGE_BACKGROUND = '#f9f8f6';

const source = await readFile(SOURCE);
for (const [path, size] of Object.entries(IMAGES)) {
  await sharp(source).resize(size).png().toFile(new URL(path, import.meta.url).pathname);
}

const logoSize = shareImage.height - 2 * SHARE_IMAGE_MARGIN;
const sideMargin = (shareImage.width - logoSize) / 2;
await sharp(source)
  .resize(logoSize)
  .extend({ top: SHARE_IMAGE_MARGIN, bottom: SHARE_IMAGE_MARGIN, left: sideMargin, right: sideMargin, background: SHARE_IMAGE_BACKGROUND })
  .flatten({ background: SHARE_IMAGE_BACKGROUND })
  .png()
  .toFile(new URL(`../public${shareImage.path}`, import.meta.url).pathname);
