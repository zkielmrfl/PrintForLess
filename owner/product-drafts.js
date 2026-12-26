let database;

function openDatabase() {
  database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('marfs-owner-products', 4);
    request.onupgradeneeded = (event) => {
      if (event.oldVersion < 1) request.result.createObjectStore('drafts', { keyPath: 'id' });
      if (event.oldVersion < 2) request.result.createObjectStore('categories', { keyPath: 'id' });
      if (event.oldVersion < 3) request.result.createObjectStore('highlights', { keyPath: 'id' });
      request.result.createObjectStore('history', { autoIncrement: true });
    };
    request.onsuccess = () => {
      const connection = request.result;
      connection.onversionchange = () => {
        connection.close();
        database = undefined;
      };
      resolve(connection);
    };
    request.onblocked = () => {
      request.onsuccess = () => request.result.close();
      reject(new Error('Close other Owner dashboard tabs and reload to update draft storage.'));
    };
    request.onerror = () => reject(request.error);
  }).catch(error => {
    database = undefined;
    throw error;
  });
  return database;
}

export async function readDrafts() {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['drafts', 'categories']);
    const products = transaction.objectStore('drafts').getAll();
    const categories = transaction.objectStore('categories').getAll();
    transaction.oncomplete = () => resolve({ products: products.result, categories: categories.result });
    transaction.onabort = () => reject(transaction.error);
  });
}

export async function readHighlightDrafts() {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('highlights');
    const highlights = transaction.objectStore('highlights').getAll();
    transaction.oncomplete = () => resolve(highlights.result);
    transaction.onabort = () => reject(transaction.error);
  });
}

export async function readHistory() {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('history');
    const records = transaction.objectStore('history').getAll();
    transaction.oncomplete = () => resolve(records.result);
    transaction.onabort = () => reject(transaction.error);
  });
}

function recordActivity(transaction, area, entries) {
  const history = transaction.objectStore('history');
  const timestamp = Date.now();
  for (const entry of entries) history.add({ ...entry, area, timestamp });
}

export async function updateHighlightDrafts(changes, activity) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['highlights', 'history'], 'readwrite');
    const store = transaction.objectStore('highlights');
    for (const change of changes) {
      if (typeof change === 'string') store.delete(change);
      else store.put({ ...change, version: crypto.randomUUID() });
    }
    recordActivity(transaction, 'services', activity);
    const highlights = store.getAll();
    transaction.oncomplete = () => {
      window.dispatchEvent(new Event('owner-history-change'));
      resolve(highlights.result);
    };
    transaction.onabort = () => reject(transaction.error);
  });
}

export async function updateDrafts(changes, categoryChange, activity) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['drafts', 'categories', 'history'], 'readwrite');
    const store = transaction.objectStore('drafts');
    transaction.oncomplete = () => {
      window.dispatchEvent(new Event('owner-history-change'));
      resolve();
    };
    transaction.onabort = () => reject(transaction.error);
    if (categoryChange) {
      const categories = transaction.objectStore('categories');
      if (categoryChange.removed) categories.put({ ...categoryChange, version: crypto.randomUUID() });
      else categories.add({ ...categoryChange, version: crypto.randomUUID() });
    }
    for (const change of changes) {
      if (typeof change === 'string') store.delete(change);
      else store.put({ ...change, version: crypto.randomUUID() });
    }
    recordActivity(transaction, 'products', activity);
  });
}

export async function discardDraft(name, { id, version }, title) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(name === 'categories' ? [name, 'drafts', 'history'] : [name, 'history'], 'readwrite');
    const store = transaction.objectStore(name);
    const request = store.get(id);
    let discarded = false;
    request.onsuccess = () => {
      const draft = request.result;
      if (!draft || draft.version !== version) return;

      if (name === 'categories' && !draft.removed) {
        const products = transaction.objectStore('drafts');
        const pending = products.getAll();
        pending.onsuccess = () => {
          for (const product of pending.result) {
            if (product.removed || !product.categories.includes(id)) continue;
            products.put({
              ...product,
              categories: product.categories.filter(category => category !== id),
              version: crypto.randomUUID(),
            });
          }
        };
      }

      store.delete(id);
      const area = name === 'highlights' ? 'services' : 'products';
      const subject = name === 'highlights' ? 'highlight photo' : name === 'categories' ? 'category' : 'product';
      recordActivity(transaction, area, [{
        action: 'cancel',
        subject,
        title,
        detail: draft.removed ? 'Removal draft' : 'Addition draft',
      }]);
      discarded = true;
    };
    transaction.oncomplete = () => {
      if (!discarded) {
        reject(new Error('This draft changed in another tab. Review the updated list before cancelling.'));
        return;
      }
      window.dispatchEvent(new Event('owner-history-change'));
      resolve();
    };
    transaction.onabort = () => reject(transaction.error);
  });
}

export async function clearPublishedDrafts(groups) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(Object.keys(groups), 'readwrite');
    transaction.oncomplete = resolve;
    transaction.onabort = () => reject(transaction.error);
    for (const [name, records] of Object.entries(groups)) {
      const store = transaction.objectStore(name);
      for (const { id, version } of records) {
        const request = store.get(id);
        request.onsuccess = () => {
          if (request.result && request.result.version === version) store.delete(id);
        };
      }
    }
  });
}
