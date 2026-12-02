// One editable folder of content/: its index.yml, the image files beside it, and the changes made in this session.
import { dump as dumpYaml, load as loadYaml } from 'js-yaml';

const INDEX_FILE = 'index.yml';
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_BYTES = 20_000_000;

export function notifyRejectedFiles(rejected, notify) {
  if (rejected.length) notify(`Not added (only JPEG, PNG or WebP up to 20 MB): ${rejected.join(', ')}`, true);
}

export class Document {
  // `label` returns the name shown for this document in messages. `repositoryNames` are the files its folder
  // holds in the repository; a document that is not saved yet has none.
  constructor({ folder, fields, data, label, repositoryNames, thumbnails, rawFolderUrl }) {
    Object.assign(this, { folder, fields, data, label, thumbnails, rawFolderUrl });
    this.repositoryNames = new Set(repositoryNames);
    this.savedImages = new Set(this.listImages());
    // Photos added in this session: the files still to upload, and their in-browser addresses for display.
    this.uploads = new Map();
    this.localUrls = new Map();
    this.changed = false;
    this.removed = false;
  }

  static async load({ client, folder, ...rest }) {
    const [entries, text] = await Promise.all([client.listFolder(folder), client.readText(`${folder}/${INDEX_FILE}`)]);
    return new Document({ folder, data: loadYaml(text), repositoryNames: entries.map((entry) => entry.name), ...rest });
  }

  get slug() {
    return this.folder.split('/').at(-1);
  }

  get isSaved() {
    return this.repositoryNames.has(INDEX_FILE);
  }

  // A photo the website has not built a thumbnail for yet is shown straight from the repository.
  imageUrl(name) {
    return this.localUrls.get(name) ?? this.thumbnails[name]?.url ?? `${this.rawFolderUrl}/${encodeURIComponent(name)}`;
  }

  // Width divided by height, when known.
  imageRatio(name) {
    return this.thumbnails[name]?.ratio;
  }

  // Takes in the files the website can show. Returns the names they got and the names of the files left out.
  addUploads(files) {
    const added = [];
    const rejected = [];
    for (const file of files) {
      if (!ACCEPTED_TYPES.includes(file.type) || file.size > MAX_FILE_BYTES) {
        rejected.push(file.name);
        continue;
      }
      const name = this.#findFreeName(file.name);
      this.uploads.set(name, file);
      this.localUrls.set(name, URL.createObjectURL(file));
      added.push(name);
    }
    return { added, rejected };
  }

  // A name not used in the folder yet: "photo.jpg", then "photo-2.jpg", "photo-3.jpg".
  #findFreeName(name) {
    const dot = name.lastIndexOf('.');
    const [stem, extension] = [name.slice(0, dot), name.slice(dot)];
    let candidate = name;
    for (let copy = 2; this.repositoryNames.has(candidate) || this.uploads.has(candidate); copy++) {
      candidate = `${stem}-${copy}${extension}`;
    }
    return candidate;
  }

  listImages() {
    return listImages(this.fields, this.data);
  }

  // The first thing that would stop the website from building, as a sentence, or undefined.
  findProblem() {
    return findProblem(this.fields, this.data, this.label());
  }

  // The files to write and to delete in the repository to bring it in line with this document.
  async describeChanges() {
    const pathOf = (name) => `${this.folder}/${name}`;
    if (this.removed) return { writes: [], deletions: [...this.repositoryNames].map(pathOf) };

    const used = new Set(this.listImages());
    const newPhotos = [...this.uploads].filter(([name]) => used.has(name));
    return {
      writes: [
        ...(await Promise.all(newPhotos.map(async ([name, file]) => ({ path: pathOf(name), base64: await toBase64(file) })))),
        { path: pathOf(INDEX_FILE), text: dumpYaml(withoutEmptyValues(this.data), { lineWidth: -1 }) },
      ],
      deletions: [...this.savedImages].filter((name) => !used.has(name)).map(pathOf),
    };
  }

  markSaved() {
    const used = this.listImages();
    for (const name of this.savedImages) this.repositoryNames.delete(name);
    for (const name of [INDEX_FILE, ...used]) this.repositoryNames.add(name);
    this.savedImages = new Set(used);
    this.uploads.clear();
    this.changed = false;
  }
}

function listImages(fields, data) {
  return fields.flatMap((field) => {
    const value = data[field.name];
    if (field.type === 'image') return value ? [value] : [];
    if (field.type === 'images') return value ?? [];
    if (field.type === 'list') return (value ?? []).flatMap((item) => listImages(field.fields, item));
    return [];
  });
}

function findProblem(fields, data, where) {
  for (const field of fields) {
    const value = data[field.name];
    if (field.type === 'checkbox') continue;
    if (field.type === 'list') {
      const problems = (value ?? []).map((item, index) => findProblem(field.fields, item, `${where}, ${field.itemLabel} ${index + 1}`));
      const problem = problems.find(Boolean);
      if (problem) return problem;
    } else if (!value?.length) {
      if (!field.optional) return `${where}: "${field.label}" is empty.`;
    } else if (field.isValid && !field.isValid(value)) {
      return `${where}, "${field.label}": ${field.problem}.`;
    }
  }
}

// index.yml must not carry empty values: the website treats a field that is present as filled in.
function withoutEmptyValues(value) {
  if (Array.isArray(value)) return value.map(withoutEmptyValues);
  if (typeof value !== 'object' || value === null) return value;
  const kept = Object.entries(value).filter(([, entry]) => entry !== '' && entry !== null && entry !== undefined);
  return Object.fromEntries(kept.map(([key, entry]) => [key, withoutEmptyValues(entry)]));
}

function toBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.slice(reader.result.indexOf(',') + 1));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
