// @ts-check
import { defineConfig } from 'astro/config';

// Addresses of the previous Wix site, so links already shared or indexed still land on the right place.
// Targets are relative to the old address, so they hold whether the site is served from / or from a sub-path.
const WIX_REDIRECTS = {
  '/portfolio': '../#photography',
  '/videography': '../#films',
  '/about': '../#about',
  '/contact': '../#contact',
  '/portfolio-collections/my-portfolio': '../../#photography',
  '/portfolio-collections/my-portfolio/project-title-6': '../../../photography/interiors/',
  '/portfolio-collections/my-portfolio/project-title-1': '../../../photography/industrial/',
  '/portfolio-collections/my-portfolio/project-title-4': '../../../photography/studio/',
  '/portfolio-collections/my-portfolio/project-title-2': '../../../photography/people/',
  '/portfolio-collections/my-portfolio/my-project-6': '../../../photography/social-media/',
};

// https://astro.build/config
export default defineConfig({
  redirects: WIX_REDIRECTS,
});
