import { readHighlightDrafts, updateHighlightDrafts } from './product-drafts.js';
import { mountChanges, publishDraft } from './publish.js';
import { renderMetrics, renderPie, sortMetrics } from './overview.js';

const home = document.getElementById('home');
const homeMetrics = home.querySelector('[data-overview-metrics="services"]');
const homeChart = home.querySelector('[data-overview-chart="services"]');
const homePie = homeChart.querySelector('.overview-pie');
const homeStatus = home.querySelector('[data-home-highlights-status]');
const page = document.getElementById('services');
const panel = page.querySelector('[data-services-overview]');
const sort = panel.querySelector('[data-service-sort]');
const metrics = panel.querySelector('[data-service-metrics]');
const chart = panel.querySelector('[data-service-chart]');
const total = panel.querySelector('[data-service-total]');
const filter = page.querySelector('[data-photo-service]');
const photoSort = page.querySelector('[data-photo-sort]');
const photoList = page.querySelector('[data-photo-list]');
const photoCount = page.querySelector('[data-photo-count]');
const selectAll = page.querySelector('[data-select-photos]');
const deleteSelected = page.querySelector('[data-delete-photos]');
const sourceStatus = page.querySelector('[data-photo-source-status]');
const retry = page.querySelector('[data-retry-photos]');
const status = page.querySelector('[data-photo-status]');
const add = page.querySelector('[data-add-photo]');
const updateChanges = mountChanges(page.querySelector('[data-highlight-changes]'), publishHighlightChange, async discarded => {
  drafts = await readHighlightDrafts();
  renderAll();
  if (discarded) showStatus(publicationStatus, 'Draft cancelled.');
});
const publicationStatus = page.querySelector('[data-highlight-publication-status]');
const dialog = page.querySelector('[data-photo-dialog]');
const form = page.querySelector('[data-add-photo-form]');
const formStatus = page.querySelector('[data-photo-form-status]');
const submit = form.querySelector('[type="submit"]');
const deleteDialog = page.querySelector('[data-delete-photo-dialog]');
const deleteHeading = page.querySelector('[data-delete-photo-heading]');
const deleteMessage = page.querySelector('#delete-photo-message');
const cardTemplate = document.getElementById('owner-service-photo');

const services = new Map([
  ['event-booking', 'Event Booking', '#287353'],
  ['bulk-and-custom-orders', 'Bulk & Custom Orders', '#8dc38c'],
  ['school-supplies', 'School Supplies', '#c6e27e'],
  ['portrait-prints', 'Portrait Prints', '#e8e5c6'],
].map(([id, label, color]) => [id, { id, label, color }]));
const names = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']);
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
const catalogOrigin = document.querySelector('[data-owner-products]').dataset.catalogOrigin;
const sourceUrl = new URL('/service-highlights.json', catalogOrigin || (local ? 'http://127.0.0.1:4321' : location.origin));

for (const { id, label } of services.values()) {
  filter.add(new Option(label, id));
  form.elements.service.add(new Option(label, id));
}

let published = [];
let basePhotos = new Map();
let drafts = [];
let photos = [];
let shown = [];
let loading = false;
let sourceReady = false;
let storageReady = false;
let busy = false;
let pendingRemoval = [];
let setPieService;
const selected = new Set();
const photoUrls = new Map();

function showStatus(element, message) {
  element.textContent = message;
  element.hidden = !message;
}

function highlightCount(count) {
  return count + (count === 1 ? ' highlight' : ' highlights');
}

function updateOverviewSelection() {
  for (const button of metrics.querySelectorAll('[data-select-service]')) {
    button.setAttribute('aria-pressed', String(button.dataset.selectService === filter.value));
  }
  setPieService?.(filter.value);
}

function selectService(id) {
  setServiceFilter(filter.value === id ? '' : id);
}

function setServiceFilter(id) {
  if (id !== filter.value) filter.value = id;
  selected.clear();
  updateOverviewSelection();
  renderPhotos();
}

function highlightMetrics() {
  const counts = new Map([...services.keys()].map(id => [id, 0]));
  for (const { serviceId } of photos) counts.set(serviceId, counts.get(serviceId) + 1);
  return [...services.values()].map(service => ({ ...service, count: counts.get(service.id) }));
}

function renderHomeHighlights(entries) {
  renderMetrics(homeMetrics, entries.map(entry => ({ ...entry, label: entry.label + ' highlights' })));
  renderPie(homeChart, entries, 'highlight');
  homePie.hidden = photos.length === 0;

  let message = '';
  if (!sourceReady) message = 'Site photos are unavailable.';
  else if (!storageReady) message = 'Browser drafts are unavailable.';
  else if (!photos.length) message = 'No highlights added.';
  showStatus(homeStatus, message);
}

function renderOverview(metricsForServices) {
  const entries = sortMetrics(metricsForServices, sort.value);
  total.textContent = highlightCount(photos.length) + (sourceReady ? '' : ' \u00b7 Drafts only');
  chart.hidden = !photos.length;
  renderMetrics(metrics, entries, {
    colorHeaders: true,
    decorate(value, { id, label }) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'products-category-select';
      button.dataset.selectService = id;
      button.setAttribute('aria-label', 'Filter highlights for ' + label);
      button.addEventListener('click', () => selectService(id));
      value.append(button);
    },
  });
  setPieService = renderPie(chart, entries, 'highlight', { selectedId: filter.value, onSelect: selectService });
  updateOverviewSelection();
}

function updateSelection() {
  const canEdit = storageReady && !loading && !busy;
  selectAll.checked = shown.length > 0 && selected.size === shown.length;
  selectAll.indeterminate = selected.size > 0 && selected.size < shown.length;
  selectAll.disabled = !canEdit || !shown.length;
  deleteSelected.hidden = selected.size === 0;
  deleteSelected.disabled = !canEdit;
  deleteSelected.textContent = 'Delete selected (' + selected.size + ')';
  add.disabled = !canEdit;
  updateChanges(highlightChangeRows(), canEdit && sourceReady);
  retry.disabled = loading || busy;
  for (const control of photoList.querySelectorAll('[data-photo-check], [data-delete-photo]')) {
    control.disabled = !canEdit;
  }
}

function makePhotoCard(entry) {
  const { id, serviceId, title, thumbnail } = entry;
  const service = services.get(serviceId);
  const photo = cardTemplate.content.cloneNode(true);
  photo.querySelector('li').dataset.highlightId = id;
  photo.querySelector('img').src = thumbnail;
  photo.querySelector('[data-photo-name]').textContent = title;
  const badge = photo.querySelector('[data-photo-badge]');
  badge.textContent = service.label;
  badge.style.setProperty('--service-color', service.color);
  badge.style.setProperty('--service-ink', serviceId === 'event-booking' ? '#fff' : '#172314');

  const checkbox = photo.querySelector('[data-photo-check]');
  checkbox.checked = selected.has(id);
  checkbox.setAttribute('aria-label', 'Select ' + title);
  checkbox.addEventListener('change', () => {
    if (checkbox.checked) selected.add(id);
    else selected.delete(id);
    updateSelection();
  });

  const remove = photo.querySelector('[data-delete-photo]');
  remove.setAttribute('aria-label', 'Delete ' + title);
  remove.addEventListener('click', () => requestRemoval([entry]));
  return photo;
}

function renderPhotos() {
  const serviceId = filter.value;
  shown = photos.filter(photo => !serviceId || serviceId === photo.serviceId);
  shown.sort((a, b) => {
    const byName = names.compare(a.title, b.title);
    if (photoSort.value === 'service') return names.compare(services.get(a.serviceId).label, services.get(b.serviceId).label) || byName;
    return photoSort.value === 'name-desc' ? -byName : byName;
  });
  photoCount.textContent = serviceId ? shown.length + ' of ' + highlightCount(photos.length) : highlightCount(photos.length);
  photoList.replaceChildren(...shown.map(makePhotoCard));
  showStatus(status, shown.length ? '' : serviceId ? 'No photos for this service.' : 'Add a highlight photo to get started.');
  updateSelection();
}

function renderAll() {
  const overridden = new Set(drafts.map(entry => entry.id));
  const uploads = drafts.filter(entry => services.has(entry.serviceId) && entry.photo instanceof Blob);
  const kept = new Set(uploads.map(entry => entry.id));
  for (const [id, url] of photoUrls) {
    if (kept.has(id)) continue;
    URL.revokeObjectURL(url);
    photoUrls.delete(id);
  }
  photos = published.filter(entry => !overridden.has(entry.id)).concat(uploads.map(entry => {
    if (!photoUrls.has(entry.id)) photoUrls.set(entry.id, URL.createObjectURL(entry.photo));
    return { ...entry, thumbnail: photoUrls.get(entry.id) };
  }));
  const available = new Set(photos.filter(entry => !filter.value || entry.serviceId === filter.value).map(entry => entry.id));
  for (const id of selected) if (!available.has(id)) selected.delete(id);
  const entries = highlightMetrics();
  renderOverview(entries);
  renderHomeHighlights(entries);
  renderPhotos();
}

async function loadPublishedPhotos() {
  const signal = AbortSignal.timeout(8000);
  const [sourceResponse, publishedResponse] = await Promise.all([
    fetch(sourceUrl, { signal }),
    fetch('/api/showcase', { signal }),
  ]);
  if (!sourceResponse.ok || !publishedResponse.ok) throw new Error('Highlights unavailable');
  const [entries, { highlights }] = await Promise.all([sourceResponse.json(), publishedResponse.json()]);
  if (!Array.isArray(entries) || !Array.isArray(highlights)) throw new Error('Invalid highlights response');
  basePhotos = new Map(entries.filter(entry => typeof entry?.id === 'string' && typeof entry.title === 'string' &&
    services.has(entry.serviceId) && typeof entry.thumbnail === 'string').map(entry => [
      entry.id, { ...entry, thumbnail: new URL(entry.thumbnail, sourceUrl).href },
    ]));
  const visible = new Map(basePhotos);
  for (const entry of highlights) {
    if (entry.removed) visible.delete(entry.id);
    else visible.set(entry.id, { ...entry, thumbnail: entry.media });
  }
  return [...visible.values()];
}

async function loadPhotos() {
  loading = true;
  updateSelection();
  showStatus(sourceStatus, 'Loading highlights...');
  showStatus(homeStatus, 'Loading highlights...');
  const [source, stored] = await Promise.allSettled([loadPublishedPhotos(), readHighlightDrafts()]);
  sourceReady = source.status === 'fulfilled';
  storageReady = stored.status === 'fulfilled';
  published = sourceReady ? source.value : [];
  if (storageReady) drafts = stored.value;
  const errors = [];
  if (!sourceReady) errors.push('Could not load the site photos. Check that the public site is running and retry.');
  if (!storageReady) errors.push('Draft storage is unavailable. Close any other Owner dashboard tabs and retry.');
  showStatus(sourceStatus, errors.join(' '));
  retry.hidden = errors.length === 0;
  loading = false;
  renderAll();
}

sort.addEventListener('change', () => renderOverview(highlightMetrics()));
filter.addEventListener('change', () => setServiceFilter(filter.value));
photoSort.addEventListener('change', renderPhotos);
retry.addEventListener('click', loadPhotos);
selectAll.addEventListener('change', () => {
  selected.clear();
  if (selectAll.checked) shown.forEach(({ id }) => selected.add(id));
  photoList.querySelectorAll('[data-photo-check]').forEach(checkbox => { checkbox.checked = selectAll.checked; });
  updateSelection();
});

add.addEventListener('click', () => {
  form.reset();
  form.elements.service.value = filter.value;
  showStatus(formStatus, '');
  dialog.showModal();
});
page.querySelector('[data-cancel-photo]').addEventListener('click', () => {
  if (!busy) dialog.close();
});
dialog.addEventListener('cancel', event => {
  if (busy) event.preventDefault();
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (busy || !storageReady) return;
  const data = new FormData(form);
  const title = data.get('title').trim();
  const photo = data.get('photo');
  const serviceId = data.get('service');
  if (photo?.size > 8 * 1024 * 1024) {
    showStatus(formStatus, 'Choose a photo no larger than 8 MB.');
    return;
  }
  if (!title || !services.has(serviceId) || !photo.size || !imageTypes.has(photo.type)) {
    showStatus(formStatus, 'Enter a name, choose a service, and upload a JPEG, PNG, WebP, AVIF, or GIF photo.');
    return;
  }

  busy = true;
  submit.disabled = true;
  showStatus(formStatus, '');
  updateSelection();
  try {
    const image = await createImageBitmap(photo);
    image.close();
    drafts = await updateHighlightDrafts(
      [{ id: 'draft-' + crypto.randomUUID(), title, serviceId, photo }],
      [{ action: 'add', subject: 'highlight photo', title, detail: services.get(serviceId).label }],
    );
    if (filter.value && filter.value !== serviceId) filter.value = serviceId;
    dialog.close();
  } catch {
    showStatus(formStatus, 'Could not save the photo. Check the file and try again.');
  } finally {
    busy = false;
    submit.disabled = false;
    renderAll();
    if (!dialog.open) add.focus();
  }
});

function requestRemoval(entries) {
  if (!entries.length || busy || !storageReady || deleteDialog.open) return;
  pendingRemoval = entries;
  const multiple = entries.length > 1;
  deleteHeading.textContent = multiple ? 'Delete selected photos?' : 'Delete photo?';
  const description = multiple ? entries.length + ' selected photos' : '"' + entries[0].title + '"';
  deleteMessage.textContent = 'Delete ' + description + ' from the draft highlights? Open Changes afterward to publish the removal.';
  deleteDialog.returnValue = '';
  deleteDialog.showModal();
}

deleteSelected.addEventListener('click', () => requestRemoval(shown.filter(({ id }) => selected.has(id))));
deleteDialog.addEventListener('close', async () => {
  const entries = pendingRemoval;
  pendingRemoval = [];
  if (deleteDialog.returnValue !== 'delete' || !entries.length) return;

  busy = true;
  updateSelection();
  let error = '';
  try {
    const publishedIds = new Set(published.map(({ id }) => id));
    const changes = entries.map(({ id, title, serviceId }) => publishedIds.has(id) ? { id, title, serviceId, removed: true } : id);
    const activity = entries.map(({ title, serviceId }) => ({
      action: 'remove', subject: 'highlight photo', title, detail: services.get(serviceId).label,
    }));
    drafts = await updateHighlightDrafts(changes, activity);
    const removesPublishedPhoto = entries.some(({ id }) => publishedIds.has(id));
    showStatus(publicationStatus, removesPublishedPhoto ?
      'Removal saved as a draft. Open Changes to publish it to the service gallery.' :
      'Unpublished draft removed.');
  } catch {
    error = 'Could not save the deletion. Try again.';
  } finally {
    busy = false;
    renderAll();
    if (error) showStatus(status, error);
    (photoList.querySelector('[data-delete-photo]') ?? add).focus();
  }
});

function highlightChangeRows() {
  const visible = new Map(published.map(entry => [entry.id, entry]));
  return drafts.map(entry => {
    const original = visible.get(entry.id) ?? basePhotos.get(entry.id);
    const serviceId = entry.serviceId ?? original?.serviceId ?? entry.id.split('/')[0];
    const service = services.get(serviceId);
    const action = entry.removed ? 'Remove photo' : 'Add photo';
    return {
      key: 'highlights:' + entry.id,
      store: 'highlights',
      entry,
      serviceId,
      title: entry.title ?? original?.title ?? 'Highlight photo',
      detail: service ? action + ' · ' + service.label : action,
    };
  });
}

async function publishHighlightChange({ entry, serviceId, title }) {
  busy = true;
  updateSelection();
  try {
    const saved = await readHighlightDrafts();
    const current = saved.find(record => record.id === entry.id);
    const { version, ...fields } = current ?? {};
    const outcome = await publishDraft({
      store: 'highlights', part: 'highlights', expected: entry, current,
      change: { ...fields, title, serviceId },
    });
    showStatus(publicationStatus, outcome);
    return outcome;
  } finally {
    busy = false;
    await loadPhotos();
  }
}

function startHighlights() {
  if ((home.hidden && page.hidden) || loading || (sourceReady && storageReady)) return;
  void loadPhotos();
}
window.addEventListener('hashchange', startHighlights);
startHighlights();
