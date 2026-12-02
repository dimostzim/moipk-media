// Internal links go through here so the site also works when it is served from a sub-path.
export function toUrl(path) {
  return import.meta.env.BASE_URL.replace(/\/$/, '') + path;
}
