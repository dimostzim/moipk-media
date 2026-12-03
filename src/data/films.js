// The video pages the website links to: a link pasted in the editor must be one of these.
const VIDEO_LINK_PATTERNS = [/^https:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)[\w-]{11}/, /^https:\/\/(?:www\.)?vimeo\.com\/\d+/];

export function isVideoLink(link) {
  return VIDEO_LINK_PATTERNS.some((pattern) => pattern.test(link));
}
