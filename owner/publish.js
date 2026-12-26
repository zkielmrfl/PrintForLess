import { clearPublishedDrafts, discardDraft } from './product-drafts.js';

async function encodePhoto(photo) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(photo);
  });
}

async function publishChange(part, { photo, ...entry }) {
  if (photo?.size > 8 * 1024 * 1024) throw new Error('Each photo must be 8 MB or smaller.');

  const change = photo ? { ...entry, mime: photo.type, image: await encodePhoto(photo) } : entry;
  const response = await fetch('/api/showcase/publish', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ [part]: [change] }),
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.error || 'Could not publish this change. Your draft is still saved.');
  }
  window.dispatchEvent(new Event('owner-history-change'));
}

export async function publishDraft({ store, part, expected, current, change }) {
  if (!current || current.version !== expected.version) {
    throw new Error('This draft changed in another tab. Review the updated list before publishing.');
  }
  await publishChange(part, change);
  try {
    await clearPublishedDrafts({ [store]: [current] });
  } catch {
    return 'Published. This browser could not clear the saved draft.';
  }
  return 'Published. Refresh the public site to see the change.';
}

export function mountChanges(trigger, applyDraft, refreshDrafts) {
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
  let working = false;
  let confirming = '';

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

  function makeButton(row, action, label, style, onClick) {
    const button = document.createElement('button');
    button.className = 'products-button' + (style ? ' ' + style : '');
    button.type = 'button';
    button.dataset.changeRow = row.key;
    button.dataset.changeAction = action;
    button.textContent = label;
    button.setAttribute('aria-label', label + ' draft for ' + row.title);
    button.disabled = !ready || working;
    button.addEventListener('click', onClick);
    return button;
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

    const actions = document.createElement('div');
    actions.className = 'changes-row-actions';

    if (confirming === row.key) {
      const prompt = document.createElement('p');
      prompt.className = 'changes-row-hint';
      prompt.id = dialog.id + '-discard-prompt';
      prompt.textContent = row.store === 'categories' && !row.entry.removed ?
        'Discard this category draft? Products using only this category will move to Others.' :
        'Discard this draft?';
      details.append(prompt);

      const keep = makeButton(row, 'keep', 'Keep draft', '', () => setConfirmation('', row.key));
      const discard = makeButton(row, 'discard', 'Discard', 'products-button--danger', () => applyRow(row, 'discard'));
      keep.setAttribute('aria-label', 'Keep draft for ' + row.title);
      discard.setAttribute('aria-describedby', prompt.id);
      actions.append(keep, discard);
    } else {
      if (row.blocked) {
        const hint = document.createElement('p');
        hint.className = 'changes-row-hint';
        hint.textContent = row.blocked;
        details.append(hint);
      }

      if (refreshDrafts) {
        const cancel = makeButton(row, 'cancel', 'Cancel', '', () => setConfirmation(row.key, row.key));
        cancel.dataset.changeCancel = row.key;
        actions.append(cancel);
      }

      const publish = makeButton(row, 'publish', 'Publish', 'products-button--add', () => applyRow(row, 'publish'));
      publish.dataset.changePublish = row.key;
      publish.setAttribute('aria-label', (row.entry.removed ? 'Publish removal of ' : 'Publish addition of ') + row.title);
      publish.disabled ||= Boolean(row.blocked);
      actions.append(publish);
    }
    item.append(details, actions);
    return item;
  }

  function render() {
    count.textContent = String(rows.length);
    count.hidden = !rows.length;
    trigger.disabled = !ready;
    if (!dialog.open) return;

    const { changeRow, changeAction } = document.activeElement?.dataset ?? {};
    total.textContent = rows.length + (rows.length === 1 ? ' pending draft' : ' pending drafts');
    empty.hidden = rows.length > 0;
    close.disabled = working;
    dialog.setAttribute('aria-busy', String(working));
    list.replaceChildren(...rows.map(makeRow));
    if (changeRow && !working) restoreFocus(changeRow, changeAction);
  }

  function restoreFocus(key, action) {
    const buttons = [...list.querySelectorAll('[data-change-action]:enabled')];
    const match = buttons.find(button => button.dataset.changeRow === key && button.dataset.changeAction === action);
    (match ?? buttons[0] ?? close).focus();
  }

  function setConfirmation(next, key) {
    confirming = next;
    render();
    restoreFocus(key, next ? 'keep' : 'cancel');
  }

  async function applyRow(row, action) {
    const discard = action === 'discard';
    if (working || !ready || (!discard && row.blocked)) return;
    working = true;
    confirming = '';
    setFeedback((discard ? 'Cancelling ' : 'Publishing ') + row.title + '...');
    render();
    let discarded = false;
    try {
      if (discard) {
        try {
          await discardDraft(row.store, row.entry, row.title);
          discarded = true;
        } finally {
          await refreshDrafts(discarded);
        }
        setFeedback('Draft cancelled.');
      } else setFeedback(await applyDraft(row));
    } catch (error) {
      setFeedback(discarded ? 'Draft cancelled. Refresh Owner to see the updated list.' :
        error.message || (discard ? 'Could not cancel this draft.' : 'Could not publish this draft.'));
    } finally {
      working = false;
      render();
      restoreFocus(row.key, discard ? 'cancel' : 'publish');
    }
  }

  trigger.addEventListener('click', () => {
    confirming = '';
    setFeedback('');
    dialog.showModal();
    render();
  });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('cancel', event => {
    if (working || confirming) event.preventDefault();
    if (!working && confirming) setConfirmation('', confirming);
  });

  return (nextRows, canPublish) => {
    rows = nextRows;
    if (confirming && !rows.some(row => row.key === confirming)) confirming = '';
    ready = canPublish;
    render();
  };
}
