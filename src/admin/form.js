// Draws the fields of a document as form controls that edit its data in place.
import Sortable from 'sortablejs';
import { createUploadButton, el } from './dom.js';
import { notifyRejectedFiles } from './documents.js';
import { createImageGrid } from './image-grid.js';

const RENDERERS = {
  text: renderText,
  longtext: renderText,
  checkbox: renderCheckbox,
  select: renderSelect,
  image: renderImage,
  images: createImageGrid,
  list: renderList,
};

// `data` holds the values of `fields`: the document's data, or one item of a list inside it.
// `onChange` is called with the field after each edit; `notify` shows a message to the editor.
export function renderFields({ fields, ...context }) {
  return el('div', { className: 'fields' }, ...fields.map((field) => RENDERERS[field.type]({ field, ...context })));
}

function withLabel(field, control) {
  return el(
    'label',
    { className: 'field' },
    el('span', { className: 'field-label' }, field.label),
    control,
    field.hint && el('small', {}, field.hint),
  );
}

function renderText({ field, data, onChange }) {
  const control = el(field.type === 'longtext' ? 'textarea' : 'input', { value: data[field.name] ?? '' });
  control.addEventListener('input', () => {
    data[field.name] = control.value;
    onChange(field);
  });
  return withLabel(field, control);
}

function renderCheckbox({ field, data, onChange }) {
  const control = el('input', { type: 'checkbox', checked: Boolean(data[field.name]) });
  control.addEventListener('change', () => {
    data[field.name] = control.checked;
    onChange(field);
  });
  return el('label', { className: 'field checkbox' }, control, field.label);
}

function renderSelect({ field, data, onChange }) {
  data[field.name] ??= field.options[0];
  const control = el('select', {}, ...field.options.map((option) => el('option', { value: option }, option)));
  control.value = data[field.name];
  control.addEventListener('change', () => {
    data[field.name] = control.value;
    onChange(field);
  });
  return withLabel(field, control);
}

// One photo: its preview, a button to upload another in its place and, where the photo may be left out, one to remove it.
function renderImage({ doc, field, data, onChange, notify }) {
  let box = createBox();
  return box;

  function setPhoto(name) {
    data[field.name] = name;
    onChange(field);
    const next = createBox();
    box.replaceWith(next);
    box = next;
  }

  function createBox() {
    const name = data[field.name];
    const upload = createUploadButton({
      label: 'Upload from computer',
      multiple: false,
      onFiles: (files) => {
        const { added, rejected } = doc.addUploads(files);
        if (added.length) setPhoto(added[0]);
        notifyRejectedFiles(rejected, notify);
      },
    });
    const remove = field.optional && name ? el('button', { type: 'button' }, 'Remove') : undefined;
    remove?.addEventListener('click', () => setPhoto(undefined));
    return el(
      'div',
      { className: 'field' },
      el('span', { className: 'field-label' }, field.label),
      field.hint && el('small', {}, field.hint),
      name ? el('img', { className: 'preview', src: doc.imageUrl(name), alt: name, title: name }) : el('span', { className: 'preview is-empty' }, 'No photo'),
      el('span', { className: 'buttons' }, upload, remove),
    );
  }
}

// Repeated items, each a card with its own fields: drag a card by its handle to move it.
function renderList({ field, data, onChange, ...context }) {
  data[field.name] ??= [];
  const list = el('ol', { className: 'items' });

  function createCard(item) {
    const remove = el('button', { type: 'button' }, `Delete this ${field.itemLabel}`);
    const card = el(
      'li',
      { className: 'item' },
      el('span', { className: 'handle', title: 'Drag to move' }, '⠿'),
      renderFields({ fields: field.fields, data: item, onChange: () => onChange(field), ...context }),
      remove,
    );
    card.item = item;
    remove.addEventListener('click', () => {
      if (!confirm(`Delete this ${field.itemLabel}?`)) return;
      data[field.name] = data[field.name].filter((other) => other !== item);
      card.remove();
      onChange(field);
    });
    return card;
  }

  const add = el('button', { type: 'button' }, `Add a ${field.itemLabel}`);
  add.addEventListener('click', () => {
    const item = {};
    data[field.name].push(item);
    list.append(createCard(item));
    list.lastElementChild.scrollIntoView({ block: 'nearest' });
    onChange(field);
  });

  Sortable.create(list, {
    animation: 150,
    forceFallback: true,
    handle: '.handle',
    onEnd: () => {
      data[field.name] = [...list.children].map((card) => card.item);
      onChange(field);
    },
  });

  list.replaceChildren(...data[field.name].map(createCard));
  return el('div', { className: 'field' }, el('span', { className: 'field-label' }, field.label), list, add);
}
