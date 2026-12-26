import type { CatalogEntry } from './catalog';

type Removed = { id: string; removed: true };
type PublishedPhoto = { id: string; title: string; media: string };
type PublishedProduct = PublishedPhoto & { description: string; categories: string[] };
type PublishedHighlight = PublishedPhoto & { serviceId: string };
type PublishedCategory = { id: string; label: string };

export interface PublishedShowcase {
  products: (PublishedProduct | Removed)[];
  categories: (PublishedCategory | Removed)[];
  highlights: (PublishedHighlight | Removed)[];
}

const ownerOrigin = import.meta.env.PUBLIC_OWNER_ORIGIN?.trim() ||
  (import.meta.env.DEV ? 'http://127.0.0.1:4322' : '');
export const hasOwnerShowcase = Boolean(ownerOrigin);
let request: Promise<PublishedShowcase | undefined> | undefined;

async function fetchPublication() {
  if (!ownerOrigin) return undefined;
  try {
    const response = await fetch(new URL('/api/showcase', ownerOrigin), {
      credentials: 'omit', signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error('Published catalog unavailable');
    const value: PublishedShowcase = await response.json();
    if (![value.products, value.categories, value.highlights].every(Array.isArray)) {
      throw new Error('Invalid published catalog');
    }
    return value;
  } catch (error) {
    if (import.meta.env.DEV && !import.meta.env.PUBLIC_OWNER_ORIGIN) return undefined;
    throw error;
  }
}

export function loadPublication(force = false) {
  if (force) request = undefined;
  request ??= fetchPublication().catch(error => {
    request = undefined;
    throw error;
  });
  return request;
}

export function publishedPhotoUrl(path: string) {
  return new URL(path, ownerOrigin).href;
}

export function publishedService(publication: PublishedShowcase | undefined, service: string) {
  const removed = new Set<string>();
  const photos: CatalogEntry[] = [];
  for (const entry of publication?.highlights ?? []) {
    if ('removed' in entry) removed.add(entry.id);
    else if (entry.serviceId === service) {
      const image = publishedPhotoUrl(entry.media);
      photos.push({ id: entry.id, image, thumbnail: image, title: entry.title, kind: 'work', categories: [] });
    }
  }
  return { removed, photos };
}

export function applyPublishedProducts(
  initial: CatalogEntry[],
  labels: [string, string][],
  publication: PublishedShowcase,
) {
  const available = new Map(labels);
  for (const entry of publication.categories) {
    if ('removed' in entry) available.delete(entry.id);
    else available.set(entry.id, entry.label);
  }
  const entries = new Map(initial.map(entry => [entry.id ?? entry.image, entry]));
  for (const entry of publication.products) {
    if ('removed' in entry) entries.delete(entry.id);
    else {
      const photo = publishedPhotoUrl(entry.media);
      entries.set(entry.id, { ...entry, kind: 'product', image: photo, thumbnail: photo });
    }
  }
  const items = [...entries.values()].map(entry => {
    const categories = entry.categories.filter(id => id !== '__others__' && available.has(id));
    if (categories.length) return { ...entry, categories };
    available.set('__others__', 'Others');
    return { ...entry, categories: ['__others__'] };
  });
  return { items, categories: [...available] };
}
