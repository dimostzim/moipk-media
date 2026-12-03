# moipk media website

The website of moipk media, a photography and visual content studio in Alexandroupolis, Greece. It is a static site built with [Astro](https://astro.build) and published by GitHub Pages. Its pages follow the studio's earlier Wix site: Home, Photography (with one gallery page per category), Videography, About and Contact.

## Change the content

Photos, their order, the texts, the videos and the contact links are edited in the browser at `/admin` on the published site, with no code involved. A save there makes one commit to this repository, and the site rebuilds itself in a few minutes.

The editor is part of this project (`src/admin/`). It has one section per page of the website and opens on Photography, where every photo of a category is shown as a thumbnail grid: drag to reorder, select and delete, upload from the computer, choose the cover.

It writes the files in `content/`:

| File | Holds |
| --- | --- |
| `content/categories/<category>/index.yml` | Title, description, cover photo, optional mobile cover photo and the ordered photo list of one category; the photos sit in the same folder |
| `content/pages/home/index.yml` | The line under the name, the three photos, an optional mobile photo for each, the headings and texts of the home page |
| `content/pages/photography/index.yml` | The heading and text above the categories |
| `content/pages/videography/index.yml` | The videos: link, title, still image |
| `content/pages/about/index.yml` | The About text and photos |
| `content/pages/contact/index.yml` | The contact heading, text, photo and links |

The fields of each file are declared twice and must stay in step: for the site in `src/content.config.ts`, and for the editor in `src/admin/schema.js`.

Upload JPEG files of a few megabytes; the build makes the small versions the site serves.

### Signing in to the editor

The editor asks once per device for an access key: a GitHub fine-grained token that has read and write access to this repository's contents. Every save is made in the name of the account that created the token.

## Run it locally

Node.js 22 or newer is required.

```sh
npm install
npm run dev      # local preview at http://localhost:4321
npm run build    # writes the finished site to dist/
```

The first build resizes every photo and takes about two minutes. Later builds reuse the resized files.

The editor at `http://localhost:4321/admin/` works locally too, but it always reads and writes the repository on GitHub, not the files on this computer.

## Change the logo

Replace `src/assets/logo/emblem-source.svg` and run `npm run logo`. The script writes the images the site uses: `mark.png` in the same folder (the logo in the header), and in `public/` the browser icons and `share-image.png`, which apps show beside a shared link to the site.

## Addresses of the previous Wix site

`/videography`, `/about` and `/contact` are the same addresses as on the Wix site. `astro.config.mjs` redirects the ones that differ (`/portfolio` and the gallery pages) to the matching pages here.
