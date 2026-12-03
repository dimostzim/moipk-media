// The brand name, the search-engine description and the menu. All other text is in content/ and is edited at /admin.
export const site = {
  name: 'moipk media',
  description:
    'moipk media is an independent photography and visual content studio in Alexandroupolis, Greece: interiors, architecture, commercial work, portraits, weddings and short films.',
};

// The image that apps show beside a shared link to the site, in the wide shape those apps use.
// `npm run logo` draws it at this size.
export const shareImage = { path: '/share-image.png', width: 1200, height: 630 };

export const menu = [
  { label: 'Home', path: '/' },
  { label: 'Photography', path: '/photography/' },
  { label: 'Videography', path: '/videography/' },
  { label: 'About', path: '/about/' },
  { label: 'Contact', path: '/contact/' },
];
