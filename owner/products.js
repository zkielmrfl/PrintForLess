import { readDrafts, updateDrafts } from './product-drafts.js';
import { mountChanges, publishDraft } from './publish.js';
import { renderBrowseOverview, setBrowseStatus } from './home-overview.js';
import { browseCategoryColors, renderMetrics, renderPie, sortMetrics } from './overview.js';

const page = document.querySelector('[data-owner-products]');
const home = document.getElementById('home');
const frame = page.querySelector('[data-product-preview]');
const toggle = page.querySelector('[data-preview-toggle]');
const preview = page.querySelector('#browse-preview');
const previewStatus = page.querySelector('[data-preview-status]');
const list = page.querySelector('[data-products-list]');
const categoryGrid = page.querySelector('[data-category-grid]');
const categoryMetrics = page.querySelector('[data-category-metrics]');
const addCategory = page.querySelector('[data-add-category]');
const categoryDialog = page.querySelector('[data-category-dialog]');
const categoryForm = page.querySelector('[data-add-category-form]');
const categoryFormStatus = page.querySelector('[data-category-form-status]');
const categorySubmit = categoryForm.querySelector('[type="submit"]');
const categorySort = page.querySelector('[data-category-sort]');
const categoryChart = page.querySelector('[data-category-chart]');
const categoryTotal = page.querySelector('[data-category-total]');
const categoriesStatus = page.querySelector('[data-categories-status]');
const categoryCountNote = page.querySelector('[data-category-count-note]');
const category = page.querySelector('[data-product-category]');
const sort = page.querySelector('[data-product-sort]');
const count = page.querySelector('[data-product-count]');
const status = page.querySelector('[data-product-status]');
const retry = page.querySelector('[data-retry-products]');
const updateChanges = mountChanges(page.querySelector('[data-product-changes]'), publishProductChange, async discarded => {
  await refreshDrafts();
  renderCategoryOverview();
  render();
  if (discarded) showStatus(publicationStatus, 'Draft cancelled.');
});
const publicationStatus = page.querySelector('[data-product-publication-status]');
const selectAll = page.querySelector('[data-select-all]');
const deleteSelected = page.querySelector('[data-delete-selected]');
const add = page.querySelector('[data-add-product]');
const dialog = page.querySelector('[data-product-dialog]');
const form = page.querySelector('[data-add-product-form]');
const formStatus = page.querySelector('[data-form-status]');
const productCategory = form.elements.category;
const newCategoryField = form.querySelector('[data-new-category-field]');
const newCategoryInput = form.elements.newCategory;
const deleteDialog = page.querySelector('[data-delete-product-dialog]');
const deleteForm = deleteDialog.querySelector('form');
const deleteHeading = deleteDialog.querySelector('[data-delete-heading]');
const deleteMessage = deleteDialog.querySelector('[data-delete-message]');
const deleteConfirm = deleteDialog.querySelector('[data-delete-confirm]');
const newCategoryOption = '__add_category__';
const othersCategory = { id: '__others__', label: 'Others' };
const rowTemplate = document.getElementById('owner-product-row');
const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
const catalogUrl = new URL('/catalog-preview/', page.dataset.catalogOrigin || (local ? 'http://127.0.0.1:4321' : location.origin));
const selected = new Set();

let categories = new Map();
let publishedCategories = [];
let draftCategories = [];
let hiddenCategoryIds = new Set();
let published = [];
let drafts = [];
let shown = [];
let ready = false;
let storageReady = false;
let busy = false;
let timeout;
let previewHeight;
let setPieCategory;

function showStatus(element, message) {
  element.textContent = message;
  element.hidden = !message;
}

function draftProducts() {
  const overridden = new Set(drafts.map(draft => draft.id));
  const active = [...published.filter(product => !overridden.has(product.id)), ...drafts.filter(draft => !draft.removed)];
  return active.map(product => {
    const assigned = product.categories.filter(id => id !== othersCategory.id && categories.has(id));
    return { ...product, categories: assigned.length ? assigned : [othersCategory.id] };
  });
}

function categoryNameKey(name) {
  return name.normalize('NFKC').trim().toLowerCase();
}

function customCategoryColor(id) {
  let hue = 0;
  for (const character of id) hue = (hue * 31 + character.codePointAt(0)) % 360;
  return 'hsl(' + hue + ' 45% 66%)';
}

function renderCategoryOverview() {
  const products = draftProducts();
  const metrics = new Map([...categories].map(([id, label]) => [id, {
    id,
    label,
    count: 0,
    color: id === othersCategory.id ? '#a4adb0' : browseCategoryColors.get(id) ?? customCategoryColor(id),
  }]));
  let hasMultipleCategories = false;
  for (const product of products) {
    const assigned = new Set(product.categories);
    if (assigned.size > 1) hasMultipleCategories = true;
    for (const id of assigned) metrics.get(id).count++;
  }
  const entries = sortMetrics([...metrics.values()], categorySort.value);

  if (ready) renderBrowseOverview([...metrics.values()], products.length);
  categorySort.disabled = entries.length < 2;
  categoryTotal.textContent = products.length + (products.length === 1 ? ' product' : ' products');
  categoryGrid.hidden = !ready;
  addCategory.disabled = !storageReady || busy;
  categoryChart.hidden = !products.length;
  categoryCountNote.hidden = !hasMultipleCategories;
  showStatus(categoriesStatus, products.length ? '' : 'No products to chart.');
  renderMetrics(categoryMetrics, entries, { colorHeaders: true, decorate: addCategoryCardControls });
  setPieCategory = renderPie(categoryChart, entries, 'product', {
    selectedId: category.value,
    onSelect: selectCategory,
  });
}

function addCategoryCardControls(value, { id, label }) {
  const selectButton = document.createElement('button');
  selectButton.type = 'button';
  selectButton.className = 'products-category-select';
  selectButton.dataset.selectCategory = id;
  selectButton.setAttribute('aria-label', 'Show products in ' + label);
  selectButton.setAttribute('aria-pressed', String(category.value === id));
  selectButton.disabled = !ready || busy;
  selectButton.addEventListener('click', () => selectCategory(id));
  value.append(selectButton);

  if (id === othersCategory.id) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'products-category-remove';
  button.dataset.removeCategory = id;
  button.setAttribute('aria-label', 'Remove category ' + label);
  button.disabled = !storageReady || busy;
  button.addEventListener('click', () => requestCategoryRemoval(id, label));
  value.append(button);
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
  const labels = product => product.categories.map(id => categories.get(id)).join(', ');
  const compareNames = (a, b) => collator.compare(a.title, b.title);
  const filter = category.value;
  shown = filter ? products.filter(product => product.categories.includes(filter)) : products;
  shown.sort((a, b) => {
    if (sort.value === 'category') return collator.compare(labels(a), labels(b)) || compareNames(a, b);
    return sort.value === 'name-desc' ? compareNames(b, a) : compareNames(a, b);
  });
  const ids = new Set(shown.map(product => product.id));
  for (const id of selected) if (!ids.has(id)) selected.delete(id);
  const rows = shown.map(product => {
    const row = rowTemplate.content.cloneNode(true);
    row.querySelector('[data-row-name]').textContent = product.title;
    row.querySelector('[data-row-category]').textContent = labels(product);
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
    remove.addEventListener('click', () => requestDeletion([product]));
    return row;
  });
  list.replaceChildren(...rows);
  const noun = products.length === 1 ? 'product' : 'products';
  count.textContent = category.value ? shown.length + ' of ' + products.length + ' ' + noun : products.length + ' ' + noun;
  if (!shown.length) showStatus(status, category.value ? 'No products in this category.' : 'Add a product to get started.');
  else showStatus(status, '');
  category.disabled = !ready || busy;
  add.disabled = !ready || !storageReady || busy;
  updateChanges(productChangeRows(), ready && storageReady && !busy);
  updateSelection();
  for (const button of categoryMetrics.querySelectorAll('[data-select-category]')) {
    button.setAttribute('aria-pressed', String(button.dataset.selectCategory === filter));
    button.disabled = category.disabled;
  }
  setPieCategory?.(filter);
  sendPreviewCategory();
}

function updatePreview() {
  const opened = toggle.getAttribute('aria-expanded') === 'true';
  preview.hidden = !opened;
  frame.hidden = !opened || !ready;
  previewStatus.hidden = ready;
  if (previewHeight) frame.style.height = previewHeight + 'px';
}

function sendPreviewCategory() {
  if (!ready) return;
  frame.contentWindow.postMessage({
    type: 'marfs-catalog-category',
    id: category.value,
  }, catalogUrl.origin);
}

function sendDrafts() {
  if (!ready) return;
  frame.contentWindow.postMessage({
    type: 'marfs-catalog-drafts',
    categories: draftCategories.filter(entry => !entry.removed && categories.has(entry.id)),
    removedCategories: [...hiddenCategoryIds],
    fallbackCategory: othersCategory,
    removed: drafts.filter(draft => draft.removed).map(draft => draft.id),
    added: drafts.filter(draft => !draft.removed),
  }, catalogUrl.origin);
}

function updateCategoryOptions() {
  const filterValue = category.value;
  const formValue = productCategory.value;
  hiddenCategoryIds = new Set(draftCategories.filter(entry => entry.removed).map(entry => entry.id));
  categories = new Map(publishedCategories.filter(([id]) => !hiddenCategoryIds.has(id)));
  for (const { id, label, removed } of draftCategories) {
    if (!removed) categories.set(id, label);
  }
  // Fold any pre-existing category named Others into the built-in fallback.
  for (const [id, label] of categories) {
    if (id !== othersCategory.id && categoryNameKey(label) === categoryNameKey(othersCategory.label)) {
      hiddenCategoryIds.add(id);
      categories.delete(id);
    }
  }
  categories.set(othersCategory.id, othersCategory.label);
  category.replaceChildren(new Option('All', ''));
  productCategory.replaceChildren(new Option('Choose a category', ''));
  for (const [id, label] of categories) {
    category.add(new Option(label, id));
    productCategory.add(new Option(label, id));
  }
  productCategory.add(new Option('+ Add new category', newCategoryOption));
  category.value = filterValue;
  if (category.selectedIndex === -1) category.value = '';
  productCategory.value = categories.has(formValue) || formValue === newCategoryOption ? formValue : '';
  updateNewCategoryField();
}

async function refreshDrafts() {
  const stored = await readDrafts();
  drafts = stored.products;
  draftCategories = stored.categories;
  updateCategoryOptions();
  sendDrafts();
}

async function loadCatalog() {
  clearTimeout(timeout);
  retry.hidden = true;
  ready = false;
  updateChanges(productChangeRows(), false);
  add.disabled = true;
  setBrowseStatus('Loading products...');
  count.textContent = 'Loading products...';
  showStatus(categoriesStatus, 'Loading category totals...');
  showStatus(status, '');
  previewStatus.textContent = 'Loading Browse Products...';
  updatePreview();
  frame.src = catalogUrl.href;
  timeout = setTimeout(() => {
    if (ready) return;
    count.textContent = 'Products unavailable';
    setBrowseStatus('The public catalog is unavailable.');
    showStatus(categoriesStatus, 'Category totals are unavailable.');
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
  if (message?.type === 'marfs-catalog-category-change' && typeof message.id === 'string') {
    if (!selectCategory(message.id)) sendPreviewCategory();
    return;
  }
  if (message?.type !== 'marfs-catalog-data' || !Array.isArray(message.products) || !Array.isArray(message.categories)) return;

  clearTimeout(timeout);
  ready = true;
  published = message.products;
  publishedCategories = message.categories;
  try {
    await refreshDrafts();
    storageReady = true;
    render();
  } catch {
    storageReady = false;
    updateCategoryOptions();
    sendDrafts();
    render();
    showStatus(status, 'Draft storage is unavailable. Close any other Owner dashboard tabs and reload.');
  }
  renderCategoryOverview();
  updatePreview();
});

toggle.addEventListener('click', () => {
  const opened = toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', String(opened));
  toggle.textContent = (opened ? 'Hide' : 'View') + ' Browse Products';
  updatePreview();
});

function selectCategory(id) {
  if (!ready || busy || category.value === id || (id && !categories.has(id))) return false;
  category.value = id;
  applyCategoryFilter();
  return true;
}

function applyCategoryFilter() {
  selected.clear();
  render();
}

categorySort.addEventListener('change', renderCategoryOverview);
category.addEventListener('change', applyCategoryFilter);
sort.addEventListener('change', render);
selectAll.addEventListener('change', () => {
  selected.clear();
  if (selectAll.checked) shown.forEach(product => selected.add(product.id));
  list.querySelectorAll('[data-row-select]').forEach(checkbox => { checkbox.checked = selectAll.checked; });
  updateSelection();
});

async function saveChanges(changes, categoryChange, activity = []) {
  if (categoryChange) {
    activity = [{
      action: categoryChange.removed ? 'remove' : 'add',
      subject: 'category',
      title: categoryChange.label,
    }, ...activity];
  }

  try {
    await updateDrafts(changes, categoryChange, activity);
  } catch (error) {
    if (error?.name === 'ConstraintError') await refreshDrafts();
    throw error;
  }
  await refreshDrafts();
}

function confirmRemoval(heading, message, actionLabel, apply) {
  if (busy || !storageReady || deleteDialog.open) return;
  deleteHeading.textContent = heading;
  deleteMessage.textContent = message;
  deleteConfirm.textContent = actionLabel;
  deleteForm.onsubmit = event => {
    if (event.submitter !== deleteConfirm) return;
    event.preventDefault();
    deleteDialog.close();
    void apply();
  };
  deleteDialog.showModal();
}

function requestDeletion(products) {
  if (!products.length) return;
  const multiple = products.length > 1;
  const description = multiple ? products.length + ' selected products' : '"' + products[0].title + '"';
  confirmRemoval(
    multiple ? 'Delete selected products?' : 'Delete product?',
    'Delete ' + description + ' from the draft catalog? Open Changes afterward to publish the removal.',
    'Delete',
    () => deleteProducts(products),
  );
}

function requestCategoryRemoval(id, label) {
  confirmRemoval(
    'Remove category?',
    'Remove "' + label + '" from the draft catalog? Its products will stay in the catalog and move to Others if no category remains. Open Changes afterward to publish the removal.',
    'Remove category',
    async () => {
      busy = true;
      let error = '';
      try {
        await saveChanges([], { id, label, removed: true });
      } catch {
        error = 'Could not remove the category. Try again.';
      } finally {
        busy = false;
        renderCategoryOverview();
        render();
        if (error) showStatus(categoriesStatus, error);
        else showStatus(publicationStatus, 'Category removal saved as a draft. Open Changes to publish it.');
        addCategory.focus({ preventScroll: true });
      }
    },
  );
}

async function deleteProducts(products) {
  const publishedIds = new Set(published.map(({ id }) => id));
  busy = true;
  render();
  try {
    const changes = products.map(({ id, title }) => publishedIds.has(id) ? { id, title, removed: true } : id);
    const activity = products.map(({ title }) => ({ action: 'remove', subject: 'product', title }));
    await saveChanges(changes, undefined, activity);
    products.forEach(({ id }) => selected.delete(id));
    busy = false;
    renderCategoryOverview();
    render();
    const removesPublishedProduct = products.some(({ id }) => publishedIds.has(id));
    showStatus(publicationStatus, removesPublishedProduct ?
      'Removal saved as a draft. Open Changes to publish it to Browse Products.' :
      'Unpublished draft removed.');
  } catch {
    busy = false;
    render();
    showStatus(status, 'Could not save the deletion. Try again.');
  }
}
deleteSelected.addEventListener('click', () => requestDeletion(shown.filter(product => selected.has(product.id))));

function readNewCategory(input, feedback) {
  const label = input.value.trim().replace(/\s+/g, ' ');
  if (!label || label.length > input.maxLength) {
    showStatus(feedback, 'Enter a category name up to 50 characters.');
    input.focus();
    return;
  }
  const key = categoryNameKey(label);
  if (key === 'all' || [...categories.values()].some(name => categoryNameKey(name) === key)) {
    showStatus(feedback, 'That category name is already in use. Choose a different name.');
    input.focus();
    return;
  }

  // A fresh ID keeps old assignments detached when a removed name is reused.
  const usedIds = new Set([...publishedCategories.map(([id]) => id), ...draftCategories.map(({ id }) => id)]);
  const baseId = 'draft-category-' + key;
  let id = baseId;
  for (let suffix = 2; usedIds.has(id); suffix++) id = baseId + '-' + suffix;
  return { id, label };
}

addCategory.addEventListener('click', () => {
  if (busy) return;
  categoryForm.reset();
  showStatus(categoryFormStatus, '');
  categoryDialog.showModal();
});
page.querySelector('[data-cancel-category]').addEventListener('click', () => categoryDialog.close());

categoryForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (busy) return;
  const newCategory = readNewCategory(categoryForm.elements.label, categoryFormStatus);
  if (!newCategory) return;

  busy = true;
  categorySubmit.disabled = true;
  showStatus(categoryFormStatus, '');
  try {
    await saveChanges([], newCategory);
    categoryDialog.close();
  } catch {
    showStatus(categoryFormStatus, 'Could not save the new category. Check the name and try again.');
  } finally {
    busy = false;
    categorySubmit.disabled = false;
    renderCategoryOverview();
    render();
  }
});

function updateNewCategoryField() {
  const creating = productCategory.value === newCategoryOption;
  newCategoryField.hidden = !creating;
  newCategoryInput.disabled = !creating;
  newCategoryInput.required = creating;
}

productCategory.addEventListener('change', () => {
  updateNewCategoryField();
  showStatus(formStatus, '');
  if (!newCategoryInput.disabled) newCategoryInput.focus();
});

add.addEventListener('click', () => {
  form.reset();
  productCategory.value = categories.has(category.value) ? category.value : '';
  updateNewCategoryField();
  showStatus(formStatus, '');
  dialog.showModal();
});
page.querySelector('[data-cancel-product]').addEventListener('click', () => dialog.close());

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (busy) return;
  const data = new FormData(form);
  const title = data.get('title').trim();
  let selectedCategory = data.get('category');
  let newCategory;
  if (selectedCategory === newCategoryOption) {
    newCategory = readNewCategory(newCategoryInput, formStatus);
    if (!newCategory) return;
    selectedCategory = newCategory.id;
  }
  const photo = data.get('photo');
  if (photo?.size > 8 * 1024 * 1024) {
    showStatus(formStatus, 'Choose a photo no larger than 8 MB.');
    return;
  }
  if (!title || (!newCategory && !categories.has(selectedCategory)) || !photo?.size) {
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
    }], newCategory, [{ action: 'add', subject: 'product', title }]);
    if (category.value && category.value !== selectedCategory) category.value = '';
    dialog.close();
  } catch {
    showStatus(formStatus, 'Could not add the product. Check the photo and try again.');
  } finally {
    busy = false;
    form.querySelector('[type="submit"]').disabled = false;
    renderCategoryOverview();
    render();
  }
});

function productChangeRows() {
  const names = new Map(published.map(({ id, title }) => [id, title]));
  const labels = new Map(publishedCategories);
  const pendingLabels = new Map(draftCategories.filter(entry => !entry.removed && !labels.has(entry.id))
    .map(({ id, label }) => [id, label]));

  const categoryRows = draftCategories.map(entry => ({
    key: 'categories:' + entry.id,
    store: 'categories',
    part: 'categories',
    entry,
    title: entry.label ?? labels.get(entry.id) ?? 'Catalog category',
    detail: entry.removed ? 'Remove category' : 'Add category',
  }));
  const productRows = drafts.map(entry => {
    const required = (entry.categories ?? []).map(id => pendingLabels.get(id)).filter(Boolean);
    return {
      key: 'products:' + entry.id,
      store: 'drafts',
      part: 'products',
      entry,
      title: entry.title ?? names.get(entry.id) ?? 'Catalog product',
      detail: entry.removed ? 'Remove product' : 'Add product',
      blocked: required.length ? 'Publish the category first: ' + required.join(', ') + '.' : '',
    };
  });
  return [...categoryRows, ...productRows];
}

async function publishProductChange({ store, part, entry, title }) {
  busy = true;
  render();
  let outcome;
  try {
    const saved = await readDrafts();
    const records = store === 'categories' ? saved.categories : saved.products;
    const current = records.find(record => record.id === entry.id);
    const { version, ...fields } = current ?? {};
    const change = { ...fields, title };
    if (part === 'products' && !fields.removed && current) {
      const pending = new Set(saved.categories.filter(category => !category.removed).map(category => category.id));
      const known = new Set(publishedCategories.map(([id]) => id));
      if (fields.categories.some(id => pending.has(id) && !known.has(id))) {
        throw new Error('Publish the product category first.');
      }
      change.categories = fields.categories.filter(id => categories.has(id));
      if (!change.categories.length) change.categories = [othersCategory.id];
    }
    outcome = await publishDraft({ store, part, expected: entry, current, change });
    showStatus(publicationStatus, outcome);
    return outcome;
  } finally {
    try {
      await refreshDrafts();
    } catch {
      storageReady = false;
    }
    busy = false;
    render();
    if (outcome) void loadCatalog();
    else renderCategoryOverview();
  }
}

retry.addEventListener('click', loadCatalog);
function startProducts() {
  if ((!page.hidden || !home.hidden) && !frame.hasAttribute('src')) loadCatalog();
}
window.addEventListener('hashchange', startProducts);
startProducts();
