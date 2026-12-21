let database;

function openDatabase() {
  database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('marfs-owner-products', 2);
    request.onupgradeneeded = (event) => {
      if (event.oldVersion < 1) request.result.createObjectStore('drafts', { keyPath: 'id' });
      request.result.createObjectStore('categories', { keyPath: 'id' });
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

export async function updateDrafts(changes, categoryChange) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['drafts', 'categories'], 'readwrite');
    const store = transaction.objectStore('drafts');
    transaction.oncomplete = resolve;
    transaction.onabort = () => reject(transaction.error);
    if (categoryChange) {
      const categories = transaction.objectStore('categories');
      if (categoryChange.removed) categories.put(categoryChange);
      else categories.add(categoryChange);
    }
    for (const change of changes) {
      if (typeof change === 'string') store.delete(change);
      else store.put(change);
    }
  });
}
