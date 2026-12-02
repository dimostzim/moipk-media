// Creates an element: el('button', { type: 'button', className: 'primary' }, 'Save').
// Children that are false, null or undefined are left out, so `condition && el(...)` works as a child.
export function el(tag, properties = {}, ...children) {
  const element = Object.assign(document.createElement(tag), properties);
  element.append(...children.filter((child) => child !== false && child !== null && child !== undefined));
  return element;
}

// A button that opens the computer's file chooser and hands the chosen files to `onFiles`.
export function createUploadButton({ label, multiple, onFiles }) {
  const input = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', multiple, hidden: true });
  input.addEventListener('change', () => {
    onFiles([...input.files]);
    input.value = '';
  });
  const button = el('button', { type: 'button' }, label);
  button.addEventListener('click', () => input.click());
  return el('span', { className: 'upload' }, button, input);
}
