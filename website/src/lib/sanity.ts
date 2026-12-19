interface ShowcasePhoto {
  image: URL;
  alt?: string;
}

export interface ShowcaseEntry extends ShowcasePhoto {
  id?: string;
  title: string;
  kind: 'product' | 'work';
  description?: string;
  gallery?: ShowcasePhoto[];
  categories: string[];
}

interface Category {
  id: string;
  label: string;
}

const projectId = import.meta.env.PUBLIC_SANITY_PROJECT_ID?.trim();
const dataset = import.meta.env.PUBLIC_SANITY_DATASET?.trim();

export const hasSanity = Boolean(
  projectId && /^[a-z0-9]+$/.test(projectId) && dataset && /^[a-z0-9_-]+$/.test(dataset),
);

const query = `{
  "categories": *[_type == "showcaseCategory" && $scope in scopes && defined(slug.current) && defined(title)]
    | order(order asc, title asc) {"id": slug.current, "label": title},
  "items": *[_type == "showcaseItem" && defined(title) && defined(image.asset) &&
    (($scope == "home" && kind == "product") || ($scope != "home" && $scope in services))]
    | order(coalesce(featured, false) desc, title asc) {
      "id": _id, title, kind, description, "alt": image.alt, "image": image.asset->url,
      "gallery": coalesce(gallery[]{"image": asset->url, alt}, []),
      "categories": coalesce(categories[]->slug.current, [])
    }
}`;

function validCategory(value: unknown): value is Category {
  if (!value || typeof value !== 'object') return false;
  const { id, label } = value as Partial<Category>;
  return typeof id === 'string' && id.length > 0 && typeof label === 'string' && label.trim().length > 0;
}

function readPhoto(value: unknown): ShowcasePhoto | undefined {
  if (!value || typeof value !== 'object') return;
  const photo = value as Record<string, unknown>;
  if (typeof photo.image !== 'string') return;

  let image: URL;
  try {
    image = new URL(photo.image);
  } catch {
    return;
  }
  if (image.origin !== 'https://cdn.sanity.io' ||
    !image.pathname.startsWith(`/images/${projectId}/${dataset}/`)) return;
  return { image, alt: typeof photo.alt === 'string' ? photo.alt : undefined };
}

function readEntry(value: unknown): ShowcaseEntry | undefined {
  const cover = readPhoto(value);
  if (!cover) return;
  const entry = value as Record<string, unknown>;
  if (typeof entry.title !== 'string' || !entry.title.trim()) return;

  return {
    ...cover,
    id: typeof entry.id === 'string' ? entry.id : undefined,
    title: entry.title,
    kind: entry.kind === 'product' ? 'product' : 'work',
    description: typeof entry.description === 'string' ? entry.description : undefined,
    gallery: Array.isArray(entry.gallery)
      ? entry.gallery.map(readPhoto).filter(photo => photo !== undefined)
      : undefined,
    categories: Array.isArray(entry.categories)
      ? entry.categories.filter((category): category is string => typeof category === 'string')
      : [],
  };
}

export async function fetchShowcase(scope: string) {
  const url = new URL(`https://${projectId}.apicdn.sanity.io/v2025-02-19/data/query/${dataset}`);
  url.searchParams.set('query', query);
  url.searchParams.set('$scope', JSON.stringify(scope));
  url.searchParams.set('perspective', 'published');

  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error('The showcase could not be loaded.');

  const { result } = await response.json();
  if (!Array.isArray(result?.items) || !Array.isArray(result.categories)) {
    throw new Error('The showcase response was incomplete.');
  }

  return {
    categories: (result.categories as unknown[]).filter(validCategory),
    items: (result.items as unknown[]).map(readEntry).filter((entry) => entry !== undefined),
  };
}

export function photoUrl(source: URL, width: number) {
  const url = new URL(source);
  url.searchParams.set('w', String(width));
  url.searchParams.set('fit', 'max');
  url.searchParams.set('auto', 'format');
  return url.href;
}
