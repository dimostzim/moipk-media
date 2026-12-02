// The "Manage photos" page: every photo of a category as a thumbnail grid that can be reordered by dragging,
// with adding, deleting and choosing the cover. Saving writes content/categories/<category>/ in the repository.
import { dump as dumpYaml, load as loadYaml } from 'js-yaml';
import Sortable, { MultiDrag } from 'sortablejs';
import { createRepoClient, GitHubError } from './github.js';

const TOKEN_KEY = 'moipk-photo-manager-key';
const CATEGORIES_PATH = 'content/categories';
const INDEX_FILE = 'index.yml';
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_BYTES = 20_000_000;

Sortable.mount(new MultiDrag());

const view = Object.fromEntries(
  [...document.querySelectorAll('[data-part]')].map((element) => [element.dataset.part, element]),
);

let client;
let repoAddress;
// One entry per category: { slug, title, photos: [{ name, url, ratio?, file? }], cover, folderNames, deleted, changed }.
let categories = [];
let current;

view.signIn.addEventListener('submit', (event) => {
  event.preventDefault();
  openManager(view.keyInput.value.trim());
});
view.signOut.addEventListener('click', () => {
  localStorage.removeItem(TOKEN_KEY);
  location.reload();
});
view.addButton.addEventListener('click', () => view.fileInput.click());
view.fileInput.addEventListener('change', () => {
  addFiles([...view.fileInput.files]);
  view.fileInput.value = '';
});
view.grid.addEventListener('dragover', (event) => {
  if (event.dataTransfer.types.includes('Files')) event.preventDefault();
});
view.grid.addEventListener('drop', (event) => {
  if (!event.dataTransfer.files.length) return;
  event.preventDefault();
  addFiles([...event.dataTransfer.files]);
});
view.selectAll.addEventListener('click', () => setSelection(true));
view.deselect.addEventListener('click', () => setSelection(false));
view.coverButton.addEventListener('click', makeSelectedPhotoCover);
view.deleteButton.addEventListener('click', deleteSelectedPhotos);
view.saveButton.addEventListener('click', save);
view.zoom.addEventListener('input', () => view.grid.style.setProperty('--tile-height', `${view.zoom.value}rem`));
window.addEventListener('beforeunload', (event) => {
  if (categories.some((category) => category.changed)) event.preventDefault();
});

Sortable.create(view.grid, {
  animation: 150,
  // The library's own drag, driven by pointer movement: it behaves the same in every browser and on touch.
  forceFallback: true,
  multiDrag: true,
  selectedClass: 'is-selected',
  // Without this a click on a toolbar button would clear the selection before the button acts on it.
  avoidImplicitDeselect: true,
  onSelect: updateToolbar,
  onDeselect: updateToolbar,
  onEnd: readOrderFromGrid,
});

const savedKey = localStorage.getItem(TOKEN_KEY);
if (savedKey) openManager(savedKey);
else show('signIn');

async function openManager(token) {
  view.signInError.textContent = '';
  show('loading');
  try {
    const config = loadYaml(await (await fetch(view.manager.dataset.configUrl)).text());
    repoAddress = config.backend;
    client = createRepoClient({ ...repoAddress, token });
    const thumbnails = await (await fetch(view.manager.dataset.thumbnailsUrl)).json();
    categories = await loadCategories(thumbnails);
  } catch (error) {
    if (!(error instanceof GitHubError)) throw error;
    view.signInError.textContent =
      error.status === 401 ? 'This access key was not accepted. Check that you pasted all of it.' : error.message;
    show('signIn');
    return;
  }
  localStorage.setItem(TOKEN_KEY, token);
  renderTabs();
  openCategory(categories[0]);
  show('manager');
}

async function loadCategories(thumbnails) {
  const folders = (await client.listFolder(CATEGORIES_PATH)).filter((entry) => entry.type === 'dir');
  const loaded = await Promise.all(
    folders.map(async ({ name: slug }) => {
      const folder = `${CATEGORIES_PATH}/${slug}`;
      const [entries, text] = await Promise.all([client.listFolder(folder), client.readText(`${folder}/${INDEX_FILE}`)]);
      const data = loadYaml(text);
      return {
        slug,
        title: data.title,
        order: data.order ?? Infinity,
        cover: data.cover,
        photos: data.photos.map((name) => ({ name, ...(thumbnails[slug]?.[name] ?? { url: rawFileUrl(slug, name) }) })),
        folderNames: new Set(entries.map((entry) => entry.name)),
        deleted: [],
        changed: false,
      };
    }),
  );
  return loaded.sort((a, b) => a.order - b.order);
}

// A photo that the website has not built a thumbnail for yet is shown straight from the repository.
function rawFileUrl(slug, name) {
  return `https://raw.githubusercontent.com/${repoAddress.repo}/${repoAddress.branch}/${CATEGORIES_PATH}/${slug}/${encodeURIComponent(name)}`;
}

function show(part) {
  for (const name of ['signIn', 'loading', 'manager']) view[name].hidden = name !== part;
}

function renderTabs() {
  view.tabs.replaceChildren(
    ...categories.map((category) => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.textContent = category.title;
      tab.addEventListener('click', () => openCategory(category));
      category.tab = tab;
      return tab;
    }),
  );
}

function openCategory(category) {
  // The drag library keeps its own record of selected tiles, so they are released before the grid is refilled.
  setSelection(false);
  current = category;
  for (const other of categories) other.tab.setAttribute('aria-pressed', String(other === category));
  view.grid.replaceChildren(...category.photos.map(createTile));
  refresh();
}

function createTile(photo) {
  const tile = document.createElement('li');
  tile.dataset.name = photo.name;
  tile.title = photo.name;
  // With the shape known up front, the tile has its final size before its image arrives.
  if (photo.ratio) tile.style.aspectRatio = photo.ratio;
  const image = document.createElement('img');
  image.src = photo.url;
  image.alt = photo.name;
  image.loading = 'lazy';
  image.draggable = false;
  tile.append(image);
  return tile;
}

const selectedTiles = () => [...view.grid.querySelectorAll('.is-selected')];

function setSelection(selected) {
  for (const tile of view.grid.children) Sortable.utils[selected ? 'select' : 'deselect'](tile);
  updateToolbar();
}

function readOrderFromGrid() {
  const byName = new Map(current.photos.map((photo) => [photo.name, photo]));
  const reordered = [...view.grid.children].map((tile) => byName.get(tile.dataset.name));
  if (reordered.some((photo, index) => photo !== current.photos[index])) markChanged();
  current.photos = reordered;
  refresh();
}

function addFiles(files) {
  const rejected = [];
  for (const file of files) {
    if (!ACCEPTED_TYPES.includes(file.type) || file.size > MAX_FILE_BYTES) {
      rejected.push(file.name);
      continue;
    }
    const name = freeName(file.name);
    current.folderNames.add(name);
    const photo = { name, url: URL.createObjectURL(file), file };
    current.photos.push(photo);
    view.grid.append(createTile(photo));
  }
  if (files.length > rejected.length) {
    markChanged();
    view.grid.lastElementChild.scrollIntoView({ block: 'nearest' });
  }
  refresh();
  if (rejected.length) {
    setStatus(`Not added (only JPEG, PNG or WebP up to 20 MB): ${rejected.join(', ')}`, true);
  }
}

// A name not yet used in the category's folder: "photo.jpg", then "photo-2.jpg", "photo-3.jpg".
function freeName(name) {
  const dot = name.lastIndexOf('.');
  const [stem, extension] = [name.slice(0, dot), name.slice(dot)];
  let candidate = name;
  for (let copy = 2; current.folderNames.has(candidate); copy++) candidate = `${stem}-${copy}${extension}`;
  return candidate;
}

function makeSelectedPhotoCover() {
  current.cover = selectedTiles()[0].dataset.name;
  markChanged();
  refresh();
}

function deleteSelectedPhotos() {
  const tiles = selectedTiles();
  if (tiles.length === current.photos.length) {
    setStatus('A category needs at least one photo.', true);
    return;
  }
  if (!confirm(`Delete ${tiles.length} ${tiles.length === 1 ? 'photo' : 'photos'} from ${current.title}?`)) return;
  const names = new Set(tiles.map((tile) => tile.dataset.name));
  for (const photo of current.photos.filter((candidate) => names.has(candidate.name))) {
    // A photo added in this session exists only here; one from the repository must be deleted there.
    if (!photo.file) current.deleted.push(photo.name);
  }
  current.photos = current.photos.filter((photo) => !names.has(photo.name));
  if (names.has(current.cover)) current.cover = undefined;
  for (const tile of tiles) {
    Sortable.utils.deselect(tile);
    tile.remove();
  }
  markChanged();
  refresh();
}

function markChanged() {
  current.changed = true;
  setStatus('');
}

// Brings the cover mark, the counters and the buttons in line with the current state.
function refresh() {
  const coverName = current.cover ?? current.photos[0].name;
  for (const tile of view.grid.children) tile.classList.toggle('is-cover', tile.dataset.name === coverName);
  for (const category of categories) category.tab.classList.toggle('is-changed', category.changed);
  view.count.textContent = `${current.photos.length} photos`;
  view.saveButton.disabled = !categories.some((category) => category.changed);
  updateToolbar();
}

function updateToolbar() {
  const selected = selectedTiles().length;
  view.coverButton.disabled = selected !== 1;
  view.deleteButton.disabled = selected === 0;
  view.deleteButton.textContent = selected > 1 ? `Delete ${selected} photos` : 'Delete';
}

function setStatus(text, isProblem = false) {
  view.status.textContent = text;
  view.status.classList.toggle('is-problem', isProblem);
}

async function save() {
  const changed = categories.filter((category) => category.changed);
  const uploads = changed.flatMap((category) => category.photos.filter((photo) => photo.file));
  view.manager.inert = true;
  setStatus('Saving…');
  try {
    const writes = [];
    for (const category of changed) writes.push(...(await describeWrites(category)));
    await client.commit({
      message: `update photos: ${changed.map((category) => category.slug).join(', ')}`,
      writes,
      deletions: changed.flatMap((category) => category.deleted.map((name) => `${CATEGORIES_PATH}/${category.slug}/${name}`)),
      onUpload: (done) => setStatus(`Uploading photo ${done} of ${uploads.length}…`),
    });
  } catch (error) {
    view.manager.inert = false;
    if (!(error instanceof GitHubError)) throw error;
    // 409 and 422 mean the branch moved between reading it and writing the commit.
    const moved = error.status === 409 || error.status === 422;
    setStatus(moved ? 'The website changed while you were saving. Press Save again.' : error.message, true);
    return;
  }
  for (const category of changed) {
    for (const photo of category.photos) delete photo.file;
    category.deleted = [];
    category.changed = false;
  }
  view.manager.inert = false;
  refresh();
  setStatus('Saved. The website shows the changes in a few minutes.');
}

// The files to write for one category: its new photos and its list.
// The list file is read again first, so a title or description edited elsewhere meanwhile is kept.
async function describeWrites(category) {
  const folder = `${CATEGORIES_PATH}/${category.slug}`;
  const data = loadYaml(await client.readText(`${folder}/${INDEX_FILE}`));
  data.photos = category.photos.map((photo) => photo.name);
  if (category.cover) data.cover = category.cover;
  else delete data.cover;
  const newPhotos = category.photos.filter((photo) => photo.file);
  return [
    ...(await Promise.all(newPhotos.map(async (photo) => ({ path: `${folder}/${photo.name}`, base64: await toBase64(photo.file) })))),
    { path: `${folder}/${INDEX_FILE}`, text: dumpYaml(data, { lineWidth: -1 }) },
  ];
}

function toBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.slice(reader.result.indexOf(',') + 1));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
