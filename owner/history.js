import { readHistory } from './product-drafts.js';

const page = document.getElementById('history');
const filters = page.querySelector('.history-filters');
const list = page.querySelector('[data-history-records]');
const status = page.querySelector('[data-history-status]');
const retry = page.querySelector('[data-history-retry]');
const template = document.getElementById('owner-history-record');
const areas = { products: 'Products', services: 'Services' };
const actions = { add: 'Added', remove: 'Removed' };
const dates = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

let records = null;
let loadId = 0;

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

  const detail = card.querySelector('.history-detail');
  detail.textContent = record.detail ?? '';
  detail.hidden = !record.detail;
  return card;
}

function showStatus(message) {
  status.textContent = message;
  status.hidden = !message;
}

function render() {
  if (!records) return;

  const area = filters.querySelector(':checked').value;
  const visible = records.filter(record => area === 'all' || record.area === area);
  list.replaceChildren(...visible.map(makeRecord));
  if (visible.length) showStatus('');
  else if (area === 'all') showStatus('No changes recorded yet.');
  else showStatus('No changes recorded for ' + areas[area] + '.');
}

async function loadHistory() {
  if (page.hidden) return;
  const requestId = ++loadId;
  retry.hidden = true;
  if (!records) showStatus('Loading history...');
  try {
    const stored = await readHistory();
    if (requestId !== loadId) return;
    records = stored.reverse().sort((a, b) => b.timestamp - a.timestamp);
    render();
  } catch {
    if (requestId !== loadId) return;
    records = null;
    list.replaceChildren();
    showStatus('Could not load history from this browser.');
    retry.hidden = false;
  }
}

filters.addEventListener('change', render);
retry.addEventListener('click', loadHistory);
window.addEventListener('hashchange', loadHistory);
window.addEventListener('focus', loadHistory);
window.addEventListener('owner-history-change', loadHistory);
void loadHistory();
