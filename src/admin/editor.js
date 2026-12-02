// The editor at /admin: signs in with the access key, shows one section per page of the website,
// and saves every change to the repository in one commit.
import Sortable from 'sortablejs';
import { Document } from './documents.js';
import { el } from './dom.js';
import { renderFields } from './form.js';
import { createRepoClient, GitHubError } from './github.js';
import { CATEGORIES_FOLDER, CATEGORY_FIELDS, PAGES, PAGES_FOLDER, REPOSITORY } from './schema.js';

const TOKEN_KEY = 'moipk-editor-key';

const view = Object.fromEntries(
  [...document.querySelectorAll('[data-part]')].map((element) => [element.dataset.part, element]),
);

let client;
let thumbnails;
// The documents of the pages, by page id, and of the categories, in the order the website lists them.
const pageDocuments = new Map();
let categories = [];
// Saved categories deleted in this session; their folders leave the repository on the next save.
let removedCategories = [];
let openPage = PAGES[0];
let openCategory;

view.signIn.addEventListener('submit', (event) => {
  event.preventDefault();
  startEditor(view.keyInput.value.trim());
});
view.signOut.addEventListener('click', () => {
  localStorage.removeItem(TOKEN_KEY);
  location.reload();
});
view.saveButton.addEventListener('click', save);
window.addEventListener('beforeunload', (event) => {
  if (listDocuments().some((doc) => doc.changed)) event.preventDefault();
});

const savedKey = localStorage.getItem(TOKEN_KEY);
if (savedKey) startEditor(savedKey);
else show('signIn');

async function startEditor(token) {
  view.signInError.textContent = '';
  show('loading');
  client = createRepoClient({ ...REPOSITORY, token });
  try {
    thumbnails = await (await fetch(view.editor.dataset.thumbnailsUrl)).json();
    await loadDocuments();
  } catch (error) {
    if (!(error instanceof GitHubError)) throw error;
    view.signInError.textContent =
      error.status === 401 ? 'This access key was not accepted. Check that you pasted all of it.' : error.message;
    show('signIn');
    return;
  }
  localStorage.setItem(TOKEN_KEY, token);
  renderSectionTabs();
  renderOpenSection();
  show('editor');
}

async function loadDocuments() {
  const folders = (await client.listFolder(CATEGORIES_FOLDER)).filter((entry) => entry.type === 'dir');
  const [pages, loadedCategories] = await Promise.all([
    Promise.all(PAGES.map((page) => Document.load({ client, ...describePage(page) }))),
    Promise.all(folders.map((folder) => Document.load({ client, ...describeCategory(folder.name) }))),
  ]);
  PAGES.forEach((page, index) => pageDocuments.set(page.id, pages[index]));
  categories = loadedCategories.sort((a, b) => (a.data.order ?? Infinity) - (b.data.order ?? Infinity));
  openCategory = categories[0];
}

const describePage = (page) => ({ ...locateFolder(`${PAGES_FOLDER}/${page.id}`), fields: page.fields, label: () => page.label });

function describeCategory(slug) {
  const description = { ...locateFolder(`${CATEGORIES_FOLDER}/${slug}`), fields: CATEGORY_FIELDS };
  return { ...description, label: () => categories.find((doc) => doc.folder === description.folder)?.data.title ?? slug };
}

// Where a content folder's thumbnails and its raw files are found.
function locateFolder(folder) {
  return {
    folder,
    thumbnails: thumbnails[folder] ?? {},
    rawFolderUrl: `https://raw.githubusercontent.com/${REPOSITORY.repo}/${REPOSITORY.branch}/${folder}`,
  };
}

const listDocuments = () => [...pageDocuments.values(), ...categories, ...removedCategories];

function show(part) {
  for (const name of ['signIn', 'loading', 'editor']) view[name].hidden = name !== part;
}

function notify(text, isProblem = false) {
  view.status.textContent = text;
  view.status.classList.toggle('is-problem', isProblem);
}

function markChanged(doc) {
  doc.changed = true;
  notify('');
  refreshMarks();
}

// Shows which sections hold changes that are not saved yet, and whether there is anything to save.
function refreshMarks() {
  for (const tab of view.sections.children) {
    const page = tab.page;
    const docs = [pageDocuments.get(page.id), ...(page.hasCategories ? [...categories, ...removedCategories] : [])];
    tab.classList.toggle('is-changed', docs.some((doc) => doc.changed));
    tab.setAttribute('aria-pressed', String(page === openPage));
  }
  for (const tab of view.section.querySelectorAll('.category-tabs button')) {
    tab.classList.toggle('is-changed', tab.doc.changed);
    tab.setAttribute('aria-pressed', String(tab.doc === openCategory));
  }
  view.saveButton.disabled = !listDocuments().some((doc) => doc.changed);
}

function renderSectionTabs() {
  view.sections.replaceChildren(
    ...PAGES.map((page) => {
      const tab = el('button', { type: 'button' }, page.label);
      tab.page = page;
      tab.addEventListener('click', () => {
        openPage = page;
        renderOpenSection();
      });
      return tab;
    }),
  );
}

function renderOpenSection() {
  const doc = pageDocuments.get(openPage.id);
  const pageFields = renderFields({ doc, fields: openPage.fields, data: doc.data, onChange: () => markChanged(doc), notify });
  // The categories and their photos lead; the page's own heading and text follow.
  view.section.replaceChildren(
    ...(openPage.hasCategories ? [...renderCategories(), el('h2', {}, `Text of the ${openPage.label} page`)] : []),
    pageFields,
  );
  refreshMarks();
}

// The categories: a row of tabs that can be dragged into order, and the open category's fields and photos.
function renderCategories() {
  const tabs = el('div', { className: 'category-tabs' }, ...categories.map(createCategoryTab));
  Sortable.create(tabs, { animation: 150, forceFallback: true, onEnd: () => readCategoryOrder(tabs) });
  const add = el('button', { type: 'button' }, 'New category');
  add.addEventListener('click', addCategory);
  return [
    el('small', {}, 'Click a category to open it. Drag a category to change its place on the website.'),
    el('div', { className: 'category-bar' }, tabs, add),
    openCategory ? renderCategory(openCategory) : el('p', {}, 'There are no categories yet.'),
  ];
}

function createCategoryTab(doc) {
  const tab = el('button', { type: 'button' }, doc.data.title);
  tab.doc = doc;
  tab.addEventListener('click', () => {
    openCategory = doc;
    renderOpenSection();
  });
  return tab;
}

function renderCategory(doc) {
  const remove = el('button', { type: 'button' }, 'Delete this category');
  remove.addEventListener('click', () => deleteCategory(doc));
  const onChange = (field) => {
    markChanged(doc);
    if (field?.name === 'title') view.section.querySelector('.category-tabs [aria-pressed="true"]').textContent = doc.data.title;
  };
  return el(
    'div',
    { className: 'category' },
    renderFields({ doc, fields: CATEGORY_FIELDS, data: doc.data, onChange, notify }),
    remove,
  );
}

function readCategoryOrder(tabs) {
  categories = [...tabs.children].map((tab) => tab.doc);
  numberCategories();
}

// Each category stores its place; only those whose place moved count as changed.
function numberCategories() {
  categories.forEach((doc, index) => {
    if (doc.data.order === index + 1) return;
    doc.data.order = index + 1;
    doc.changed = true;
  });
  refreshMarks();
}

function addCategory() {
  const title = prompt('Name of the new category')?.trim();
  if (!title) return;
  const data = { title, description: '', hidden: false, order: categories.length + 1, photos: [] };
  const doc = new Document({ ...describeCategory(findFreeSlug(title)), data, repositoryNames: [] });
  categories.push(doc);
  openCategory = doc;
  markChanged(doc);
  renderOpenSection();
}

// The folder name and page address of a category: its title in lower-case Latin letters and digits.
function findFreeSlug(title) {
  const base = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'category';
  const taken = new Set([...categories, ...removedCategories].map((doc) => doc.slug));
  let slug = base;
  for (let copy = 2; taken.has(slug); copy++) slug = `${base}-${copy}`;
  return slug;
}

function deleteCategory(doc) {
  if (!confirm(`Delete the category "${doc.data.title}" and all its photos?`)) return;
  categories = categories.filter((other) => other !== doc);
  if (doc.isSaved) {
    doc.removed = true;
    doc.changed = true;
    removedCategories.push(doc);
  }
  openCategory = categories[0];
  numberCategories();
  notify('');
  renderOpenSection();
}

async function save() {
  const changed = listDocuments().filter((doc) => doc.changed);
  const problem = changed.filter((doc) => !doc.removed).map((doc) => doc.findProblem()).find(Boolean);
  if (problem) {
    notify(problem, true);
    return;
  }
  view.editor.inert = true;
  view.saveButton.disabled = true;
  notify('Saving…');
  try {
    const changes = await Promise.all(changed.map((doc) => doc.describeChanges()));
    const writes = changes.flatMap((change) => change.writes);
    const uploadCount = writes.filter((write) => write.base64).length;
    await client.commit({
      message: `update content: ${changed.map((doc) => doc.slug).join(', ')}`,
      writes,
      deletions: changes.flatMap((change) => change.deletions),
      onUpload: (done) => notify(`Uploading photo ${done} of ${uploadCount}…`),
    });
  } catch (error) {
    view.editor.inert = false;
    refreshMarks();
    if (!(error instanceof GitHubError)) throw error;
    // 409 and 422 mean the branch moved between reading it and writing the commit.
    const moved = error.status === 409 || error.status === 422;
    notify(moved ? 'The website changed while you were saving. Press Save again.' : error.message, true);
    return;
  }
  for (const doc of changed) doc.markSaved();
  removedCategories = [];
  view.editor.inert = false;
  refreshMarks();
  notify('Saved. The website shows the changes in a few minutes.');
}
