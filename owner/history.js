import { readHistory } from './product-drafts.js';

const page = document.getElementById('history');
const filters = page.querySelector('.history-filters');
const search = page.querySelector('.history-search');
const searchInput = search.elements.query;
const list = page.querySelector('[data-history-records]');
const status = page.querySelector('[data-history-status]');
const sourceStatus = page.querySelector('[data-history-source-status]');
const retry = page.querySelector('[data-history-retry]');
const template = document.getElementById('owner-history-record');
const areas = { products: 'Products', services: 'Services' };
const actions = { add: 'Added', remove: 'Removed', cancel: 'Cancelled draft' };
const dates = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const periods = [
  [0, 'Today'],
  [1, 'Yesterday'],
  [7, 'Last week'],
  [30, 'Last month'],
  [365, 'Last year'],
  [Infinity, 'Older'],
];

let records = null;
let loadId = 0;
let searchTerms = [];

function recordTitle({ action, subject, title }) {
  return actions[action] + ' ' + subject + ' \u2014 ' + title;
}

function makeRecord(record) {
  const card = template.content.cloneNode(true);
  card.querySelector('.history-record-title').textContent = recordTitle(record);

  const time = card.querySelector('time');
  time.dateTime = new Date(record.timestamp).toISOString();
  time.textContent = dates.format(record.timestamp);
  card.querySelector('[data-history-area]').textContent = areas[record.area];
  const action = card.querySelector('[data-history-action]');
  action.dataset.historyAction = record.action;
  action.textContent = actions[record.action];
  card.querySelector('[data-history-source]').textContent = record.source;

  const detail = card.querySelector('.history-detail');
  detail.textContent = record.detail ?? '';
  detail.hidden = !record.detail;
  return card;
}

function localDay(timestamp) {
  const date = new Date(timestamp);
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
}

function renderTimeline(visible) {
  const today = localDay(Date.now());
  const timeline = document.createDocumentFragment();
  const groups = new Map();

  for (const record of visible) {
    const age = today - localDay(record.timestamp);
    const [, period] = periods.find(([lastDay]) => age <= lastDay);
    if (!groups.has(period)) {
      const group = document.createElement('div');
      const heading = document.createElement('h2');
      const cards = document.createElement('ul');

      group.className = 'history-group';
      heading.className = 'history-divider';
      heading.textContent = period;
      cards.className = 'history-records';
      group.append(heading, cards);
      timeline.append(group);
      groups.set(period, cards);
    }

    groups.get(period).append(makeRecord(record));
  }

  list.replaceChildren(timeline);
}

function showStatus(message) {
  status.textContent = message;
  status.hidden = !message;
}

function matchesSearch(record) {
  if (!searchTerms.length) return true;
  const area = areas[record.area];
  const date = dates.format(record.timestamp);
  const text = [recordTitle(record), area, record.detail, record.source, date, record.action === 'remove' ? 'delete' : ''].join(' ').toLowerCase();
  return searchTerms.every(term => text.includes(term));
}

function render() {
  if (!records) return;

  const area = filters.querySelector(':checked').value;
  const visible = records.filter(record => (area === 'all' || record.area === area) && matchesSearch(record));
  renderTimeline(visible);
  if (visible.length) showStatus('');
  else if (searchTerms.length) showStatus('No records match your search.');
  else if (area === 'all') showStatus('No changes recorded yet.');
  else showStatus('No changes recorded for ' + areas[area] + '.');
}

async function readPublicationHistory() {
  const response = await fetch('/api/showcase/history', { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error('Publication history unavailable');
  return response.json();
}

async function loadHistory() {
  if (page.hidden) return;
  const requestId = ++loadId;
  retry.hidden = true;
  if (!records) showStatus('Loading history...');
  const [draft, published] = await Promise.allSettled([readHistory(), readPublicationHistory()]);
  if (requestId !== loadId) return;

  const errors = [];
  if (draft.status === 'rejected') errors.push('Draft history is unavailable in this browser.');
  if (published.status === 'rejected') errors.push('Could not load publication history.');
  sourceStatus.textContent = errors.join(' ');
  sourceStatus.hidden = !errors.length;
  retry.hidden = !errors.length;

  if (errors.length === 2) {
    records = null;
    list.replaceChildren();
    showStatus('');
    return;
  }

  records = [
    ...(draft.value ?? []).map(record => ({ ...record, source: 'Draft' })),
    ...(published.value ?? []).map(record => ({ ...record, source: 'Published' })),
  ].reverse().sort((a, b) => b.timestamp - a.timestamp);
  render();
}

search.addEventListener('submit', event => {
  event.preventDefault();
  searchTerms = searchInput.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  render();
});

searchInput.addEventListener('input', () => {
  if (searchInput.value || !searchTerms.length) return;
  searchTerms = [];
  render();
});

filters.addEventListener('change', render);
retry.addEventListener('click', loadHistory);
window.addEventListener('hashchange', loadHistory);
window.addEventListener('focus', loadHistory);
window.addEventListener('owner-history-change', loadHistory);
void loadHistory();
