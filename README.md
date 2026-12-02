# moipk media website

The website of moipk media, a photography and visual content studio in Alexandroupolis, Greece. It is a static site built with [Astro](https://astro.build) and published by GitHub Pages. Its pages follow the studio's earlier Wix site: Home, Photography (with one gallery page per category), Videography, About and Contact.

## Change the content

Photos, their order, the texts, the films and the contact links are edited in the browser at `/admin` on the published site, with no code involved. A save there commits to this repository, and the site rebuilds itself in a few minutes.

There are two pages for this:

- `/admin/photos/` is the "Manage photos" page (`src/photo-manager/`). It shows every photo of a category as a thumbnail grid: drag to reorder, select and delete, add many at once, choose the cover.
- `/admin/` is [Sveltia CMS](https://sveltiacms.app), for the texts, the videos, the contact links and the order of the categories.

Both write the files in `content/`:

| File | Holds |
| --- | --- |
| `content/categories/<category>/index.yml` | Title, description, cover photo and the ordered photo list of one category; the photos sit in the same folder |
| `content/pages/home/index.yml` | The line under the name, the three photos, the headings and texts of the home page |
| `content/pages/photography/index.yml` | The heading and text above the categories |
| `content/pages/videography/index.yml` | The videos: link, title, still image |
| `content/pages/about/index.yml` | The About text and photos |
| `content/pages/contact/index.yml` | The contact heading, text, photo and links |

The fields of each file are declared twice and must stay in step: for the site in `src/content.config.ts`, and for the editor in `public/admin/config.yml`.

Upload JPEG files of a few megabytes; the build makes the small versions the site serves.

### Signing in to the editor

Both pages take a GitHub fine-grained token that has read and write access to this repository's contents. "Manage photos" asks for it as the access key; in Sveltia CMS it goes under **Sign In Using Access Token**.

For Sveltia CMS, a sign-in without a token needs a one-time setup of [Sveltia CMS Additions](https://sveltiacms.app/en/docs/additions/setup), a free service that runs on your own Cloudflare account. After its setup wizard, add its address to `backend` in `public/admin/config.yml`:

```yaml
backend:
  name: github
  repo: dimostzim/moipk-media
  branch: main
  auth_type: additions
  base_url: https://<the worker's address>
```

## Run it locally

Node.js 22 or newer is required.

```sh
npm install
npm run dev      # local preview at http://localhost:4321
npm run build    # writes the finished site to dist/
```

The first build resizes every photo and takes about two minutes. Later builds reuse the resized files.

In Chrome or Edge, `http://localhost:4321/admin/` also edits the local files: choose **Work with Local Repository** and select this folder.

## Change the logo

Replace `src/assets/logo/emblem-source.svg` and run `npm run logo`. The script writes the images the site uses: `mark.png` in the same folder (the logo in the header) and the browser icons in `public/`.

## Addresses of the previous Wix site

`/videography`, `/about` and `/contact` are the same addresses as on the Wix site. `astro.config.mjs` redirects the ones that differ (`/portfolio` and the gallery pages) to the matching pages here.
