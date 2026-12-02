// Makes the logo images the site uses from src/assets/logo/emblem-source.svg:
// mark.png (the logo in the header) and the browser icons. Run with `npm run logo` after the logo changes.
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

const SOURCE = new URL('../src/assets/logo/emblem-source.svg', import.meta.url);
// Width in pixels of each image. The mark is three times its size on screen, for sharp display on phones.
const IMAGES = {
  '../src/assets/logo/mark.png': 132,
  '../public/favicon.png': 96,
  '../public/apple-touch-icon.png': 180,
};

const source = await readFile(SOURCE);
for (const [path, size] of Object.entries(IMAGES)) {
  await sharp(source).resize(size).png().toFile(new URL(path, import.meta.url).pathname);
}
