// What the editor at /admin edits: the repository it writes to and the fields of every file in content/.
// src/content.config.ts declares the same fields for the website and must stay in step with this file.
import { CONTACT_ICONS } from '../data/contact-icons.js';
import { isVideoLink } from '../data/films.js';

export const REPOSITORY = { repo: 'dimostzim/moipk-media', branch: 'main' };
export const PAGES_FOLDER = 'content/pages';
export const CATEGORIES_FOLDER = 'content/categories';

// Field types: 'text', 'longtext', 'checkbox', 'select' (with `options`), 'image' (one photo),
// 'images' (an ordered set of photos; `max` limits it, `coverField` and `mobileCoverField` name the fields that
// hold its desktop cover and its mobile cover)
// and 'list' (repeated items with their own `fields`). A field is required unless it says `optional`.

// The editor opens on the first page of this list.
export const PAGES = [
  {
    id: 'photography',
    label: 'Photography',
    hasCategories: true,
    fields: [
      { name: 'heading', label: 'Heading', type: 'text' },
      { name: 'text', label: 'Text', type: 'longtext', hint: 'Also shown above the categories on the home page. Press Enter to start a new line.' },
    ],
  },
  {
    id: 'home',
    label: 'Home',
    fields: [
      { name: 'tagline', label: 'Line under the name', type: 'text' },
      { name: 'hero_photo', label: 'First photo', type: 'image', hint: 'Fills the first screen, behind the name.' },
      {
        name: 'hero_photo_mobile',
        label: 'First photo on mobile',
        type: 'image',
        optional: true,
        hint: 'Shown on phones in place of the first photo; an upright photo fits best. Without one, phones show the first photo.',
      },
      { name: 'intro_heading', label: 'First heading', type: 'text' },
      { name: 'intro_text', label: 'First text', type: 'longtext' },
      { name: 'intro_photo', label: 'Second photo', type: 'image' },
      {
        name: 'intro_photo_mobile',
        label: 'Second photo on mobile',
        type: 'image',
        optional: true,
        hint: 'Shown on phones in place of the second photo, uncut. Without one, phones show the second photo.',
      },
      { name: 'portfolio_label', label: 'Heading above the categories', type: 'text' },
      { name: 'narrative_heading', label: 'Second heading', type: 'text' },
      { name: 'narrative_text', label: 'Second text', type: 'longtext' },
      { name: 'narrative_photo', label: 'Third photo', type: 'image', hint: 'Shown beside the second text, cut at the sides to fit.' },
      {
        name: 'narrative_photo_position',
        label: 'Part of the third photo that stays visible',
        type: 'text',
        hint: 'A number from 0 to 100: 0 keeps the left side, 50 the middle, 100 the right side.',
        isValid: (position) => /^\d+$/.test(position) && Number(position) <= 100,
        problem: 'type a whole number from 0 to 100',
      },
      {
        name: 'narrative_photo_mobile',
        label: 'Third photo on mobile',
        type: 'image',
        optional: true,
        hint: 'Shown on phones in place of the third photo, uncut. Without one, phones show the third photo.',
      },
      { name: 'closing_heading', label: 'Last heading', type: 'text' },
    ],
  },
  {
    id: 'videography',
    label: 'Videography',
    fields: [
      { name: 'heading', label: 'Heading', type: 'text' },
      { name: 'intro', label: 'Text', type: 'longtext' },
      {
        name: 'films',
        label: 'Videos',
        type: 'list',
        itemLabel: 'video',
        fields: [
          {
            name: 'link',
            label: 'YouTube or Vimeo link',
            type: 'text',
            isValid: isVideoLink,
            problem: 'paste the link of the video page on YouTube or Vimeo',
          },
          { name: 'title', label: 'Title', type: 'text', hint: 'Not shown on the page. Screen readers read it out.' },
          { name: 'thumbnail', label: 'Still image', type: 'image', hint: 'A click on it opens the video on YouTube or Vimeo.' },
        ],
      },
    ],
  },
  {
    id: 'about',
    label: 'About',
    fields: [
      { name: 'heading', label: 'Heading', type: 'text' },
      { name: 'text', label: 'Text', type: 'longtext', hint: 'Leave an empty line to start a new paragraph.' },
      { name: 'photos', label: 'Photos', type: 'images', max: 3, optional: true, hint: 'Up to three photos. The first is shown large.' },
    ],
  },
  {
    id: 'contact',
    label: 'Contact',
    fields: [
      { name: 'heading', label: 'Heading', type: 'text' },
      { name: 'text', label: 'Text', type: 'longtext' },
      { name: 'photo', label: 'Photo', type: 'image', optional: true },
      {
        name: 'links',
        label: 'Links',
        type: 'list',
        itemLabel: 'link',
        fields: [
          { name: 'label', label: 'Label', type: 'text' },
          { name: 'icon', label: 'Icon', type: 'select', options: Object.keys(CONTACT_ICONS) },
          { name: 'link', label: 'Link', type: 'text', hint: 'A web address, or "mailto:" followed by an email address.' },
        ],
      },
    ],
  },
];

// The photos come first: they are what a category is opened for.
export const CATEGORY_FIELDS = [
  {
    name: 'photos',
    label: 'Photos',
    type: 'images',
    coverField: 'cover',
    mobileCoverField: 'cover_mobile',
    hint: 'Drag a photo to move it. Click photos to select them; drag one of the selected to move them together. The desktop cover stands for the category on the home page and the Photography page. On phones the mobile cover stands for it; when that is a different photo from the desktop cover it is shown uncut, so an upright photo fits.',
  },
  { name: 'title', label: 'Title', type: 'text' },
  { name: 'description', label: 'Description', type: 'longtext', optional: true },
  { name: 'hidden', label: 'Hide this category from the website', type: 'checkbox' },
];
