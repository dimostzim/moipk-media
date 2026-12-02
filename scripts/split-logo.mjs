// Derives every logo file the site uses from src/assets/logo/emblem-source.svg:
// emblem.svg (every piece except the eye, inlined in the hero), eye.svg (laid over it), mark.png (the header's
// brand mark) and the browser icons.
// Run with `npm run logo` after the source logo changes.
import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { optimize } from 'svgo';

const LOGO_DIR = new URL('../src/assets/logo/', import.meta.url);
const PUBLIC_DIR = new URL('../public/', import.meta.url);
const EYE_PADDING = 12;
const ICON_SIZES = { 'favicon.png': 96, 'apple-touch-icon.png': 180 };
// Three times the mark's size on screen, for sharp display on phones.
const MARK_SIZE = 132;

const source = await readFile(new URL('emblem-source.svg', LOGO_DIR), 'utf8');
const gradients = [...source.matchAll(/<(linearGradient|radialGradient) id="([^"]+)".*?<\/\1>/gs)];
const body = source.slice(source.indexOf('</defs>') + '</defs>'.length, source.lastIndexOf('</svg>'));

const eyeGroup = matchOnce(body, /<g id="eye">.*?(?=<circle id="moon")/s);
const moon = matchOnce(body, /<circle id="moon".*?(?=<g id="stars">)/s);
const catchlight = matchOnce(body, /<circle id="catchlight"[^>]*\/>/);

// The moon sits inside the eye group in the source; it belongs with the sky.
const eye = eyeGroup.replace(/<\/g>$/, '') + '</g>' + catchlight;
const emblem = body
  .replace(eyeGroup, '')
  .replace(moon, '')
  .replace(catchlight, '')
  .replace('<circle ', '<circle id="base" ')
  .replace('<g id="stars">', `<g id="moon">${moon.replace(' id="moon"', '')}</g><g id="stars">`);

await writeFile(new URL('emblem.svg', LOGO_DIR), buildSvg(emblem, '0 0 2660 2660', 0));
await writeFile(new URL('eye.svg', LOGO_DIR), buildSvg(eye, measureEyeViewBox(eye), 1));
await sharp(Buffer.from(source)).resize(MARK_SIZE).png().toFile(new URL('mark.png', LOGO_DIR).pathname);
for (const [fileName, size] of Object.entries(ICON_SIZES)) {
  await sharp(Buffer.from(source)).resize(size).png().toFile(new URL(fileName, PUBLIC_DIR).pathname);
}

function matchOnce(text, pattern) {
  const matches = text.match(new RegExp(pattern.source, pattern.flags + 'g'));
  if (matches?.length !== 1) throw new Error(`Expected exactly one match for ${pattern}, found ${matches?.length ?? 0}`);
  return matches[0];
}

function buildSvg(markup, viewBox, pathPrecision) {
  const usedIds = new Set([...markup.matchAll(/url\(#([\w-]+)\)/g)].map((match) => match[1]));
  const defs = gradients.filter((gradient) => usedIds.has(gradient[2])).map((gradient) => gradient[0]).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"><defs>${defs}</defs>${markup}</svg>`;
  return optimize(svg, {
    plugins: [
      {
        name: 'preset-default',
        params: {
          overrides: {
            // The hero animates each piece by id, so ids, groups and separate paths must survive.
            cleanupIds: false,
            collapseGroups: false,
            mergePaths: false,
            convertShapeToPath: false,
            convertPathData: { floatPrecision: pathPrecision },
          },
        },
      },
    ],
  }).data;
}

// The lids path is the outermost eye shape and only uses absolute M and L commands.
function measureEyeViewBox(eyeMarkup) {
  const lids = matchOnce(eyeMarkup, /<path id="eye-lids" d="([^"]+)"/).match(/ d="([^"]+)"/)[1];
  if (/[^MLZ\d.\s-]/.test(lids)) throw new Error('eye-lids uses path commands other than M, L and Z');
  const numbers = lids.match(/-?\d+(\.\d+)?/g).map(Number);
  const xs = numbers.filter((_, index) => index % 2 === 0);
  const ys = numbers.filter((_, index) => index % 2 === 1);
  const left = Math.floor(Math.min(...xs)) - EYE_PADDING;
  const top = Math.floor(Math.min(...ys)) - EYE_PADDING;
  const width = Math.ceil(Math.max(...xs)) + EYE_PADDING - left;
  const height = Math.ceil(Math.max(...ys)) + EYE_PADDING - top;
  return `${left} ${top} ${width} ${height}`;
}
