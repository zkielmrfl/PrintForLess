import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const parts = ['products', 'categories', 'highlights'];
const subjects = { products: 'product', categories: 'category', highlights: 'highlight photo' };
const services = {
  'event-booking': 'Event Booking',
  'bulk-and-custom-orders': 'Bulk & Custom Orders',
  'school-supplies': 'School Supplies',
  'portrait-prints': 'Portrait Prints',
};
const uploadId = /^draft-[a-f0-9-]{36}$/;
const imageLimit = 8 * 1024 * 1024;
const signatures = {
  'image/jpeg': bytes => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
  'image/png': bytes => bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  'image/gif': bytes => ['GIF87a', 'GIF89a'].includes(bytes.toString('ascii', 0, 6)),
  'image/webp': bytes => bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP',
  'image/avif': bytes => bytes.toString('ascii', 4, 8) === 'ftyp' &&
    /avif|avis/.test(bytes.toString('ascii', 8, Math.min(bytes.readUInt32BE(0), 64))),
};
const defaultFile = fileURLToPath(new URL('./.data/showcase.sqlite', import.meta.url));

export class PublishError extends Error {}

function field(value, length, label) {
  if (typeof value !== 'string' || !value.trim() || value.length > length) throw new PublishError('Invalid ' + label + '.');
  return value.trim();
}

function readImage(record) {
  const { mime, image } = record;
  if (!Object.hasOwn(signatures, mime) || typeof image !== 'string' || image.length > Math.ceil(imageLimit / 3) * 4 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(image)) throw new PublishError('Choose a supported image up to 8 MB.');
  const bytes = Buffer.from(image, 'base64');
  if (bytes.length < 16 || bytes.length > imageLimit || !signatures[mime](bytes)) {
    throw new PublishError('The uploaded file does not match its image format.');
  }
  return { mime, bytes };
}

function normalize(part, record) {
  const id = field(record?.id, 300, 'catalog ID');
  const title = field(record.title, part === 'categories' ? 50 : 120, 'name');
  const serviceId = part === 'highlights' ? record.serviceId : undefined;
  if (part === 'highlights' && !Object.hasOwn(services, serviceId)) throw new PublishError('Choose a valid service.');
  if (record.removed === true) {
    if (part === 'categories' && id === '__others__') throw new PublishError('The Others category must be available.');
    return { entry: { id, removed: true }, title, serviceId };
  }
  if (part === 'categories') {
    if (!id.startsWith('draft-category-') || ['all', 'others'].includes(title.normalize('NFKC').toLowerCase())) {
      throw new PublishError('Choose a different category name.');
    }
    return { entry: { id, label: title }, title };
  }
  if (!uploadId.test(id)) throw new PublishError('Invalid image ID.');
  const entry = { id, title, media: '/media/' + part + '/' + id };
  if (part === 'highlights') entry.serviceId = serviceId;
  else {
    if (!Array.isArray(record.categories) || !record.categories.length || record.categories.length > 30) {
      throw new PublishError('Choose a product category.');
    }
    entry.categories = [...new Set(record.categories.map(value => field(value, 300, 'category ID')))];
    entry.description = record.description ? field(record.description, 500, 'description') : '';
  }
  return { entry, title, serviceId, ...readImage(record) };
}

export function openShowcase(file = defaultFile) {
  mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file, { timeout: 5000 });
  db.exec(`
    CREATE TABLE IF NOT EXISTS changes (
      part TEXT NOT NULL,
      id TEXT NOT NULL,
      entry TEXT NOT NULL,
      mime TEXT,
      image BLOB,
      PRIMARY KEY (part, id)
    );
    CREATE TABLE IF NOT EXISTS publication_history (
      id INTEGER PRIMARY KEY,
      timestamp INTEGER NOT NULL,
      area TEXT NOT NULL,
      action TEXT NOT NULL,
      subject TEXT NOT NULL,
      title TEXT NOT NULL,
      detail TEXT
    );
  `);
  const rows = db.prepare('SELECT part, entry FROM changes ORDER BY rowid');
  const current = db.prepare('SELECT entry, mime, image FROM changes WHERE part = ? AND id = ?');
  const write = db.prepare(`
    INSERT INTO changes (part, id, entry, mime, image) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT (part, id) DO UPDATE SET entry = excluded.entry, mime = excluded.mime, image = excluded.image
  `);
  const log = db.prepare('INSERT INTO publication_history (timestamp, area, action, subject, title, detail) VALUES (?, ?, ?, ?, ?, ?)');
  const history = db.prepare('SELECT timestamp, area, action, subject, title, detail FROM publication_history ORDER BY id');

  return {
    snapshot() {
      const published = { products: [], categories: [], highlights: [] };
      for (const { part, entry } of rows.iterate()) published[part].push(JSON.parse(entry));
      return published;
    },
    photo(part, id) {
      if (!['products', 'highlights'].includes(part) || !uploadId.test(id)) return undefined;
      return current.get(part, id);
    },
    history: () => history.all(),
    publish(changes) {
      if (!changes || typeof changes !== 'object' || Array.isArray(changes) ||
          Object.keys(changes).some(part => !parts.includes(part))) throw new PublishError('Invalid publication request.');
      const batch = parts.flatMap(part => {
        const records = changes[part] ?? [];
        if (!Array.isArray(records) || records.length > 300) throw new PublishError('Publish up to 300 changes at a time.');
        const items = records.map(record => ({ part, ...normalize(part, record) }));
        if (new Set(items.map(({ entry }) => entry.id)).size !== items.length) throw new PublishError('A change was listed twice.');
        return items;
      });

      db.exec('BEGIN IMMEDIATE');
      try {
        const timestamp = Date.now();
        for (const { part, entry, title, serviceId, mime, bytes } of batch) {
          const encoded = JSON.stringify(entry);
          const before = current.get(part, entry.id);
          if (before?.entry === encoded && before.mime === (mime ?? null) &&
              (!bytes || bytes.equals(before.image))) continue;
          if (!entry.removed && before && JSON.parse(before.entry).removed) {
            throw new PublishError('An item in this batch was already removed. Update your drafts before publishing.');
          }
          write.run(part, entry.id, encoded, mime ?? null, bytes ?? null);
          log.run(timestamp, part === 'highlights' ? 'services' : 'products', entry.removed ? 'remove' : 'add',
            subjects[part], title, serviceId ? services[serviceId] : null);
        }
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
}
