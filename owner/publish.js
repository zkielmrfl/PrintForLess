import { clearPublishedDrafts } from './product-drafts.js';

async function encodePhoto(photo) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(photo);
  });
}

export async function publishChanges(changes) {
  const images = Object.values(changes).flat().filter(entry => entry.photo);
  const totalBytes = images.reduce((sum, { photo }) => sum + photo.size, 0);
  if (images.some(({ photo }) => photo.size > 8 * 1024 * 1024)) {
    throw new Error('Each photo must be 8 MB or smaller.');
  }
  if (totalBytes > 23 * 1024 * 1024) throw new Error('This batch is too large. Publish up to 23 MB of photos at a time.');

  const payload = Object.fromEntries(await Promise.all(Object.entries(changes).map(async ([part, entries]) => [
    part,
    await Promise.all(entries.map(async ({ photo, ...entry }) => photo ?
      { ...entry, mime: photo.type, image: await encodePhoto(photo) } : entry)),
  ])));
  const response = await fetch('/api/showcase/publish', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.error || 'Could not publish the changes. Your drafts are still saved.');
  }
  window.dispatchEvent(new Event('owner-history-change'));
}

export async function publishDraft({ store, part, expected, current, change }) {
  if (!current || current.version !== expected.version) {
    throw new Error('This draft changed in another tab. Review the updated list before publishing.');
  }
  await publishChanges({ [part]: [change] });
  try {
    await clearPublishedDrafts({ [store]: [current] });
  } catch {
    return 'Published. This browser could not clear the saved draft.';
  }
  return 'Published. Refresh the public site to see the change.';
}

export function mountChanges(trigger, applyDraft) {
  const template = document.getElementById('owner-changes-dialog');
  const dialog = template.content.firstElementChild.cloneNode(true);
  const heading = dialog.querySelector('[data-changes-heading]');
  const instructions = dialog.querySelector('[data-changes-instructions]');
  const close = dialog.querySelector('[data-changes-close]');
  const total = dialog.querySelector('[data-changes-total]');
  const feedback = dialog.querySelector('[data-changes-feedback]');
  const list = dialog.querySelector('[data-changes-list]');
  const empty = dialog.querySelector('[data-changes-empty]');
  const count = trigger.querySelector('[data-changes-count]');
  let rows = [];
  let ready = false;
  let publishing = false;

  dialog.id = trigger.getAttribute('aria-controls');
  heading.id = dialog.id + '-title';
  instructions.id = dialog.id + '-instructions';
  dialog.setAttribute('aria-labelledby', heading.id);
  dialog.setAttribute('aria-describedby', instructions.id);
  document.body.append(dialog);

  function setFeedback(message) {
    feedback.textContent = message;
    feedback.hidden = !message;
  }

  function makeRow(row) {
    const item = document.createElement('li');
    item.className = 'changes-row';
    const details = document.createElement('div');
    details.className = 'changes-row-details';
    const title = document.createElement('strong');
    title.textContent = row.title;
    const metadata = document.createElement('span');
    metadata.className = 'changes-row-meta';
    metadata.textContent = row.detail;
    details.append(title, metadata);

    if (row.blocked) {
      const hint = document.createElement('p');
      hint.className = 'changes-row-hint';
      hint.textContent = row.blocked;
      details.append(hint);
    }

    const button = document.createElement('button');
    button.className = 'products-button products-button--add';
    button.type = 'button';
    button.dataset.changePublish = row.key;
    button.textContent = 'Publish';
    button.setAttribute('aria-label', (row.entry.removed ? 'Publish removal of ' : 'Publish addition of ') + row.title);
    button.disabled = !ready || publishing || Boolean(row.blocked);
    button.addEventListener('click', () => publishRow(row));
    item.append(details, button);
    return item;
  }

  function render() {
    count.textContent = String(rows.length);
    count.hidden = !rows.length;
    trigger.disabled = !ready;
    if (!dialog.open) return;

    const focused = document.activeElement?.dataset.changePublish;
    total.textContent = rows.length + (rows.length === 1 ? ' pending draft' : ' pending drafts');
    empty.hidden = rows.length > 0;
    close.disabled = publishing;
    dialog.setAttribute('aria-busy', String(publishing));
    list.replaceChildren(...rows.map(makeRow));
    if (focused && !publishing) restoreFocus(focused);
  }

  function restoreFocus(key) {
    const buttons = [...list.querySelectorAll('[data-change-publish]:enabled')];
    (buttons.find(button => button.dataset.changePublish === key) ?? buttons[0] ?? close).focus();
  }

  async function publishRow(row) {
    if (publishing || !ready || row.blocked) return;
    publishing = true;
    setFeedback('Publishing ' + row.title + '...');
    render();
    try {
      setFeedback(await applyDraft(row));
    } catch (error) {
      setFeedback(error.message || 'Could not publish this draft.');
    } finally {
      publishing = false;
      render();
      restoreFocus(row.key);
    }
  }

  trigger.addEventListener('click', () => {
    setFeedback('');
    dialog.showModal();
    render();
  });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('cancel', event => {
    if (publishing) event.preventDefault();
  });

  return (nextRows, canPublish) => {
    rows = nextRows;
    ready = canPublish;
    render();
  };
}
