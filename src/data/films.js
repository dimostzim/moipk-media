// Turns the link pasted in the editor into the address of the provider's embedded player.
const PROVIDERS = [
  {
    pattern: /^https:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/,
    toEmbedUrl: (id) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`,
  },
  {
    pattern: /^https:\/\/(?:www\.)?vimeo\.com\/(\d+)/,
    toEmbedUrl: (id) => `https://player.vimeo.com/video/${id}?autoplay=1`,
  },
];

export function getEmbedUrl(link) {
  for (const { pattern, toEmbedUrl } of PROVIDERS) {
    const match = link.match(pattern);
    if (match) return toEmbedUrl(match[1]);
  }
  throw new Error(`"${link}" is not a YouTube or Vimeo video link`);
}
