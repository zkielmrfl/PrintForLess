import { readDrafts, updateDrafts } from './product-drafts.js';

const page = document.querySelector('[data-owner-products]');
const frame = page.querySelector('[data-product-preview]');
const toggle = page.querySelector('[data-preview-toggle]');
const preview = page.querySelector('#browse-preview');
const previewStatus = page.querySelector('[data-preview-status]');
const list = page.querySelector('[data-products-list]');
const category = page.querySelector('[data-product-category]');
const sort = page.querySelector('[data-product-sort]');
const count = page.querySelector('[data-product-count]');
const status = page.querySelector('[data-product-status]');
const retry = page.querySelector('[data-retry-products]');
const selectAll = page.querySelector('[data-select-all]');
const deleteSelected = page.querySelector('[data-delete-selected]');
const add = page.querySelector('[data-add-product]');
const dialog = page.querySelector('[data-product-dialog]');
const form = page.querySelector('[data-add-product-form]');
const formStatus = page.querySelector('[data-form-status]');
const rowTemplate = document.getElementById('owner-product-row');
const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
const catalogUrl = new URL('/catalog-preview/', page.dataset.catalogOrigin || (local ? 'http://127.0.0.1:4321' : location.origin));
const selected = new Set();

let categories = new Map();
let published = [];
let drafts = [];
let shown = [];
let ready = false;
let storageReady = false;
let busy = false;
let timeout;
let previewHeight;

function showStatus(element, message) {
  element.textContent = message;
  element.hidden = !message;
}

function draftProducts() {
  const removed = new Set(drafts.filter(draft => draft.removed).map(draft => draft.id));
  return [...published.filter(product => !removed.has(product.id)), ...drafts.filter(draft => !draft.removed)];
}

function updateSelection() {
  selectAll.checked = shown.length > 0 && shown.every(product => selected.has(product.id));
  selectAll.indeterminate = selected.size > 0 && !selectAll.checked;
  selectAll.disabled = busy || shown.length === 0;
  deleteSelected.textContent = 'Delete selected (' + selected.size + ')';
  deleteSelected.hidden = selected.size === 0;
  deleteSelected.disabled = busy || !storageReady;
}

function render() {
  const products = draftProducts();
  const labels = product => product.categories.map(id => categories.get(id) ?? id).join(', ');
  const compareNames = (a, b) => collator.compare(a.title, b.title);
  shown = products.filter(product => !category.value || product.categories.includes(category.value));
  shown.sort((a, b) => {
    if (sort.value === 'category') return collator.compare(labels(a), labels(b)) || compareNames(a, b);
    return sort.value === 'name-desc' ? compareNames(b, a) : compareNames(a, b);
  });
  const ids = new Set(shown.map(product => product.id));
  for (const id of selected) if (!ids.has(id)) selected.delete(id);
  const rows = shown.map(product => {
    const row = rowTemplate.content.cloneNode(true);
    row.querySelector('[data-row-name]').textContent = product.title;
    row.querySelector('[data-row-category]').textContent = labels(product) || 'Uncategorized';
    const checkbox = row.querySelector('[data-row-select]');
    checkbox.checked = selected.has(product.id);
    checkbox.setAttribute('aria-label', 'Select ' + product.title);
    checkbox.addEventListener('change', () => {
      if (checkbox.checked) selected.add(product.id);
      else selected.delete(product.id);
      updateSelection();
    });
    const remove = row.querySelector('[data-row-delete]');
    remove.disabled = busy || !storageReady;
    remove.setAttribute('aria-label', 'Delete ' + product.title);
    remove.addEventListener('click', () => deleteProducts([product]));
    return row;
  });
  list.replaceChildren(...rows);
  const noun = products.length === 1 ? 'product' : 'products';
  count.textContent = category.value ? shown.length + ' of ' + products.length + ' ' + noun : products.length + ' ' + noun;
  if (!shown.length) showStatus(status, category.value ? 'No products in this category.' : 'Add a product to get started.');
  else showStatus(status, '');
  category.disabled = !ready || busy;
  add.disabled = !storageReady || !categories.size || busy;
  updateSelection();
}

function updatePreview() {
  const opened = toggle.getAttribute('aria-expanded') === 'true';
  preview.hidden = !opened;
  frame.hidden = !opened || !ready;
  previewStatus.hidden = ready;
  if (previewHeight) frame.style.height = previewHeight + 'px';
}

function sendDrafts() {
  if (!ready) return;
  frame.contentWindow.postMessage({
    type: 'marfs-catalog-drafts',
    removed: drafts.filter(draft => draft.removed).map(draft => draft.id),
    added: drafts.filter(draft => !draft.removed),
  }, catalogUrl.origin);
}

async function loadCatalog() {
  clearTimeout(timeout);
  retry.hidden = true;
  ready = false;
  count.textContent = 'Loading products...';
  showStatus(status, '');
  previewStatus.textContent = 'Loading Browse Products...';
  updatePreview();
  frame.src = catalogUrl.href;
  timeout = setTimeout(() => {
    if (ready) return;
    count.textContent = 'Products unavailable';
    showStatus(status, 'Could not load the public catalog. Check that the public site is running and try again.');
    previewStatus.textContent = 'Browse Products is unavailable.';
    retry.hidden = false;
  }, 12000);
}

window.addEventListener('message', async event => {
  if (event.origin !== catalogUrl.origin || event.source !== frame.contentWindow) return;
  const message = event.data;
  if (message?.type === 'marfs-catalog-size' && Number.isFinite(message.height) && message.height > 0) {
    previewHeight = message.height;
    updatePreview();
    return;
  }
  if (message?.type !== 'marfs-catalog-data' || !Array.isArray(message.products) || !Array.isArray(message.categories)) return;

  clearTimeout(timeout);
  ready = true;
  published = message.products;
  categories = new Map(message.categories);
  category.replaceChildren(new Option('All', ''));
  form.elements.category.replaceChildren(new Option('Choose a category', ''));
  for (const [id, label] of categories) {
    category.add(new Option(label, id));
    form.elements.category.add(new Option(label, id));
  }
  try {
    drafts = await readDrafts();
    storageReady = true;
    sendDrafts();
    render();
  } catch {
    render();
    showStatus(status, 'Draft storage is unavailable in this browser.');
  }
  updatePreview();
});

toggle.addEventListener('click', () => {
  const opened = toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', String(opened));
  toggle.textContent = (opened ? 'Hide' : 'View') + ' Browse Products';
  updatePreview();
});

category.addEventListener('change', () => {
  selected.clear();
  render();
});
sort.addEventListener('change', render);
selectAll.addEventListener('change', () => {
  selected.clear();
  if (selectAll.checked) shown.forEach(product => selected.add(product.id));
  list.querySelectorAll('[data-row-select]').forEach(checkbox => { checkbox.checked = selectAll.checked; });
  updateSelection();
});

async function saveChanges(changes) {
  await updateDrafts(changes);
  drafts = await readDrafts();
  sendDrafts();
}

async function deleteProducts(products) {
  if (busy || !products.length) return;
  const description = products.length === 1 ? '"' + products[0].title + '"' : products.length + ' selected products';
  if (!window.confirm('Delete ' + description + ' from this draft?')) return;
  const draftIds = new Set(drafts.filter(draft => !draft.removed).map(draft => draft.id));
  busy = true;
  render();
  try {
    await saveChanges(products.map(({ id }) => draftIds.has(id) ? id : { id, removed: true }));
    products.forEach(({ id }) => selected.delete(id));
    busy = false;
    render();
  } catch {
    busy = false;
    render();
    showStatus(status, 'Could not save the deletion. Try again.');
  }
}
deleteSelected.addEventListener('click', () => deleteProducts(shown.filter(product => selected.has(product.id))));

add.addEventListener('click', () => {
  form.reset();
  form.elements.category.value = category.value;
  showStatus(formStatus, '');
  dialog.showModal();
});
page.querySelector('[data-cancel-product]').addEventListener('click', () => dialog.close());

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (busy) return;
  const data = new FormData(form);
  const title = data.get('title').trim();
  const selectedCategory = data.get('category');
  const photo = data.get('photo');
  if (!title || !categories.has(selectedCategory) || !photo?.size) {
    showStatus(formStatus, 'Enter a product name, choose a category, and add a photo.');
    return;
  }
  if (!['image/jpeg','image/png','image/webp','image/avif','image/gif'].includes(photo.type)) {
    showStatus(formStatus, 'Choose a JPEG, PNG, WebP, AVIF, or GIF photo.');
    return;
  }

  busy = true;
  form.querySelector('[type="submit"]').disabled = true;
  showStatus(formStatus, '');
  try {
    const image = await createImageBitmap(photo);
    image.close();
    await saveChanges([{
      id: 'draft-' + crypto.randomUUID(), title, categories: [selectedCategory],
      description: data.get('description').trim(), photo,
    }]);
    if (category.value && category.value !== selectedCategory) category.value = '';
    dialog.close();
  } catch {
    showStatus(formStatus, 'Could not add the product. Check the photo and try again.');
  } finally {
    busy = false;
    form.querySelector('[type="submit"]').disabled = false;
    render();
  }
});

retry.addEventListener('click', loadCatalog);
function startProducts() {
  if (!page.hidden && !frame.hasAttribute('src')) loadCatalog();
}
window.addEventListener('hashchange', startProducts);
startProducts();
