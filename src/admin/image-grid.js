// An ordered set of photos shown as a grid of thumbnails: drag to reorder, select and delete,
// upload from the computer, and, for a set that has them, choose the cover and the cover for phones.
import Sortable, { MultiDrag } from 'sortablejs';
import { createUploadButton, el } from './dom.js';
import { notifyRejectedFiles } from './documents.js';

Sortable.mount(new MultiDrag());

// `data[field.name]` is the list of file names this grid edits in place.
export function createImageGrid({ doc, field, data, onChange, notify }) {
  data[field.name] ??= [];
  const names = () => data[field.name];
  // A set without a limit can be large, so it gets tools for working with many photos.
  const isLarge = !field.max;

  const grid = el('ol', { className: 'grid' });
  const count = el('span', { className: 'count' });
  const coverButton = field.coverField ? el('button', { type: 'button' }, 'Set as cover') : undefined;
  const phoneCoverButton = field.phoneCoverField ? el('button', { type: 'button' }) : undefined;
  const deleteButton = el('button', { type: 'button' }, 'Delete');
  const selectAll = isLarge ? el('button', { type: 'button' }, 'Select all') : undefined;
  const deselect = isLarge ? el('button', { type: 'button' }, 'Deselect') : undefined;
  const zoom = isLarge ? el('input', { type: 'range', min: 3, max: 18, step: 0.5, value: 7.5 }) : undefined;
  const upload = createUploadButton({ label: 'Upload from computer', multiple: true, onFiles: addFiles });

  const toolbar = el(
    'div',
    { className: 'toolbar' },
    upload,
    selectAll,
    deselect,
    coverButton,
    phoneCoverButton,
    deleteButton,
    zoom && el('label', { className: 'zoom' }, 'Size', zoom),
    count,
  );

  selectAll?.addEventListener('click', () => setSelection(true));
  deselect?.addEventListener('click', () => setSelection(false));
  zoom?.addEventListener('input', () => grid.style.setProperty('--tile-height', `${zoom.value}rem`));
  coverButton?.addEventListener('click', makeSelectedPhotoCover);
  phoneCoverButton?.addEventListener('click', togglePhoneCover);
  deleteButton.addEventListener('click', deleteSelectedPhotos);
  grid.addEventListener('dragover', (event) => {
    if (event.dataTransfer.types.includes('Files')) event.preventDefault();
  });
  grid.addEventListener('drop', (event) => {
    if (!event.dataTransfer.files.length) return;
    event.preventDefault();
    addFiles([...event.dataTransfer.files]);
  });

  Sortable.create(grid, {
    animation: 150,
    // The library's own drag, driven by pointer movement: it behaves the same in every browser and on touch.
    forceFallback: true,
    multiDrag: true,
    selectedClass: 'is-selected',
    // Without this a click on a toolbar button would clear the selection before the button acts on it.
    avoidImplicitDeselect: true,
    onSelect: refreshButtons,
    onDeselect: refreshButtons,
    onEnd: readOrderFromGrid,
  });

  grid.replaceChildren(...names().map(createTile));
  refresh();
  return el(
    'div',
    { className: 'field' },
    el('span', { className: 'field-label' }, field.label),
    field.hint && el('small', {}, field.hint),
    toolbar,
    grid,
  );

  function createTile(name) {
    const image = el('img', { src: doc.imageUrl(name), alt: name, loading: 'lazy', draggable: false });
    const tile = el('li', { title: name }, image);
    tile.dataset.name = name;
    // With the shape known up front, the tile has its final size before its image arrives.
    const ratio = doc.imageRatio(name);
    if (ratio) tile.style.aspectRatio = ratio;
    return tile;
  }

  function selectedTiles() {
    return [...grid.querySelectorAll('.is-selected')];
  }

  function setSelection(selected) {
    for (const tile of grid.children) Sortable.utils[selected ? 'select' : 'deselect'](tile);
    refreshButtons();
  }

  function readOrderFromGrid() {
    const reordered = [...grid.children].map((tile) => tile.dataset.name);
    if (reordered.join('/') === names().join('/')) return;
    data[field.name] = reordered;
    onChange();
    refresh();
  }

  function addFiles(files) {
    const room = field.max ? field.max - names().length : files.length;
    const { added, rejected } = doc.addUploads(files.slice(0, Math.max(room, 0)));
    if (added.length) {
      names().push(...added);
      grid.append(...added.map(createTile));
      grid.lastElementChild.scrollIntoView({ block: 'nearest' });
      onChange();
      refresh();
    }
    // After onChange, which clears the message of the step before.
    notifyRejectedFiles(rejected, notify);
    if (files.length > room) notify(`"${field.label}" holds up to ${field.max} photos.`, true);
  }

  function makeSelectedPhotoCover() {
    data[field.coverField] = selectedTiles()[0].dataset.name;
    onChange();
    refresh();
  }

  // The selected photo becomes the cover for phones; pressed on the photo that already is, it ends that.
  function togglePhoneCover() {
    const name = selectedTiles()[0].dataset.name;
    if (data[field.phoneCoverField] === name) delete data[field.phoneCoverField];
    else data[field.phoneCoverField] = name;
    onChange();
    refresh();
  }

  function deleteSelectedPhotos() {
    const tiles = selectedTiles();
    if (!confirm(`Delete ${tiles.length} ${tiles.length === 1 ? 'photo' : 'photos'}?`)) return;
    const deleted = new Set(tiles.map((tile) => tile.dataset.name));
    data[field.name] = names().filter((name) => !deleted.has(name));
    if (deleted.has(data[field.coverField])) delete data[field.coverField];
    if (deleted.has(data[field.phoneCoverField])) delete data[field.phoneCoverField];
    for (const tile of tiles) {
      // The drag library keeps its own record of selected tiles.
      Sortable.utils.deselect(tile);
      tile.remove();
    }
    onChange();
    refresh();
  }

  // Brings the cover marks, the counter and the buttons in line with the list.
  function refresh() {
    const coverName = field.coverField && (data[field.coverField] ?? names()[0]);
    const phoneCoverName = field.phoneCoverField && data[field.phoneCoverField];
    for (const tile of grid.children) {
      const marks = [tile.dataset.name === coverName && 'Cover', tile.dataset.name === phoneCoverName && 'Phone cover'].filter(Boolean);
      if (marks.length) tile.dataset.mark = marks.join(' + ');
      else delete tile.dataset.mark;
    }
    count.textContent = `${names().length} ${names().length === 1 ? 'photo' : 'photos'}`;
    refreshButtons();
  }

  function refreshButtons() {
    const selected = selectedTiles().length;
    if (coverButton) coverButton.disabled = selected !== 1;
    if (phoneCoverButton) {
      const isPhoneCover = selected === 1 && selectedTiles()[0].dataset.name === data[field.phoneCoverField];
      phoneCoverButton.disabled = selected !== 1;
      phoneCoverButton.textContent = isPhoneCover ? 'Remove phone cover' : 'Set as phone cover';
    }
    deleteButton.disabled = selected === 0;
    deleteButton.textContent = selected > 1 ? `Delete ${selected} photos` : 'Delete';
  }
}
