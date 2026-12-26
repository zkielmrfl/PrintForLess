import { fetchShowcase, hasSanity, photoUrl, type ShowcaseEntry } from './sanity';
import { applyPublishedProducts, hasOwnerShowcase, loadPublication, publishedService } from './published-showcase';

export type CatalogEntry = Omit<ShowcaseEntry, 'image'> & {
  image: string;
  thumbnail: string;
  thumbnailSrcSet?: string;
};

function mountPortraitWall(
  wall: HTMLElement,
  list: HTMLUListElement,
  makeCard: (entry: CatalogEntry) => HTMLLIElement,
) {
  const arrows = [...wall.querySelectorAll<HTMLButtonElement>('[data-portrait-step]')];
  const announcement = wall.querySelector<HTMLElement>('[data-portrait-announcement]')!;
  let entries: CatalogEntry[] = [];
  let index = 0;

  function showPortrait() {
    const entry = entries[index];
    const restoreFocus = list.contains(document.activeElement);
    list.replaceChildren(...(entry ? [makeCard(entry)] : []));
    announcement.textContent = entry?.title ?? '';
    if (restoreFocus) list.querySelector('button')?.focus({ preventScroll: true });
  }

  function move(direction: number) {
    if (entries.length < 2) return;
    index = (index + direction + entries.length) % entries.length;
    showPortrait();
  }

  for (const arrow of arrows) {
    arrow.addEventListener('click', () => move(Number(arrow.dataset.portraitStep)));
  }
  wall.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  });

  return (visible: CatalogEntry[]) => {
    entries = visible;
    index = 0;
    for (const arrow of arrows) arrow.disabled = entries.length < 2;
    showPortrait();
  };
}

export function mountCatalog(
  root: HTMLElement,
  {
    onReady,
    onCategoryChange,
  }: {
    onReady?: (items: CatalogEntry[], categories: [string, string][]) => void;
    onCategoryChange?: (id: string) => void;
  } = {},
) {
  const scope = root.dataset.catalog ?? 'home';
  const isHome = scope === 'home';
  const usesPublishedShowcase = hasOwnerShowcase && ['home', 'school-supplies', 'portrait-prints'].includes(scope);
  const search = root.querySelector<HTMLFormElement>('[data-product-search]');
  const searchInput = search?.querySelector<HTMLInputElement>('input[type="search"]');
  const clearSearch = search?.querySelector<HTMLButtonElement>('[data-product-search-clear]');
  const filters = root.querySelector<HTMLElement>('[data-category-filters]');
  const status = root.querySelector<HTMLElement>('[data-catalog-status]')!;
  const message = root.querySelector<HTMLElement>('[data-catalog-message]')!;
  const results = root.querySelector<HTMLElement>('[data-catalog-results]')!;
  const list = root.querySelector<HTMLUListElement>('[data-catalog-list]')!;
  const portraitWall = root.querySelector<HTMLElement>('[data-portrait-wall]');
  const renderWall = portraitWall ? mountPortraitWall(portraitWall, list, makeCard) : undefined;
  const counter = root.querySelector<HTMLElement>('[data-product-counter]');
  const hasProductTray = counter !== null;
  const shownCount = counter?.querySelector<HTMLElement>('[data-product-count-shown]');
  const totalCount = counter?.querySelector<HTMLElement>('[data-product-count-total]');
  const retry = root.querySelector<HTMLButtonElement>('[data-catalog-retry]')!;
  const reset = root.querySelector<HTMLButtonElement>('[data-category-reset]');
  const dialog = root.querySelector<HTMLDialogElement>('[data-photo-dialog]')!;
  const fullPhoto = dialog.querySelector<HTMLImageElement>('[data-photo-full]')!;
  const description = dialog.querySelector<HTMLElement>('[data-photo-description]')!;
  const title = dialog.querySelector<HTMLElement>('[data-photo-title]')!;
  const kind = dialog.querySelector<HTMLElement>('[data-photo-kind]')!;
  const close = dialog.querySelector<HTMLButtonElement>('.dialog-close')!;

  const localItems: CatalogEntry[] = JSON.parse(root.dataset.localProducts ?? '[]');
  let items = usesPublishedShowcase ? [] : localItems;
  let active = '';
  let state: 'idle' | 'loading' | 'ready' | 'error' = 'idle';
  let opener: HTMLButtonElement | undefined;

  const buttons = () => [...(filters?.querySelectorAll<HTMLButtonElement>('[data-category]') ?? [])];
  function publishCatalogData() {
    onReady?.(items, buttons().flatMap<[string, string]>(button => {
      const id = button.dataset.category;
      return id ? [[id, button.textContent?.trim() || id]] : [];
    }));
  }

  const kindLabel = (entry: CatalogEntry) => entry.kind === 'product' ? 'Current product' : 'Past work';

  function openPhoto(entry: CatalogEntry, trigger: HTMLButtonElement) {
    opener = trigger;
    fullPhoto.src = entry.image;
    fullPhoto.alt = entry.alt || entry.title;
    title.textContent = entry.title;
    kind.textContent = kindLabel(entry);
    description.textContent = entry.description ?? '';
    description.hidden = !entry.description;
    dialog.showModal();
  }

  function makeCard(entry: CatalogEntry) {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'photo-card';
    button.addEventListener('click', () => openPhoto(entry, button));

    const image = document.createElement('img');
    image.alt = '';
    image.loading = portraitWall ? 'eager' : 'lazy';
    image.decoding = 'async';
    if (hasProductTray && entry.thumbnailSrcSet) {
      image.sizes = 'auto, (max-width: 47.5rem) 36vw, min(18vw, 14rem)';
      image.srcset = entry.thumbnailSrcSet;
    }
    image.src = entry.thumbnail;

    const caption = document.createElement('span');
    caption.className = 'photo-card-caption';
    const name = document.createElement('strong');
    name.textContent = entry.title;
    caption.append(name);
    if (!hasProductTray && !portraitWall) {
      const label = document.createElement('small');
      label.textContent = kindLabel(entry);
      caption.append(label);
    }

    button.append(image, caption);
    item.append(button);
    return item;
  }

  function updateShownCount() {
    if (!shownCount || results.hidden) return;

    // Allow for subpixel rounding at the bottom of a snapped row.
    const bottom = list.getBoundingClientRect().bottom + 1;
    let shown = 0;
    for (const item of list.children) {
      if (item.getBoundingClientRect().bottom > bottom) break;
      shown++;
    }

    const text = String(shown);
    if (shownCount.textContent !== text) shownCount.textContent = text;
  }

  function render() {
    const currentButtons = buttons();
    const selected = currentButtons.find((button) => button.dataset.category === active);
    currentButtons.forEach((button) => button.setAttribute('aria-pressed', String(button === selected)));

    const categoryItems = active ? items.filter((entry) => entry.categories.includes(active)) : items;
    const terms = searchInput?.value.toLowerCase().match(/\S+/g) ?? [];
    let visible = categoryItems;
    if (terms.length) {
      const labels = new Map(currentButtons.map((button) => [button.dataset.category, button.textContent]));
      visible = categoryItems.filter((entry) => {
        const categories = entry.categories.map((category) => labels.get(category) ?? category);
        const text = [entry.title, entry.description, ...categories].join(' ').toLowerCase();
        return terms.every((term) => text.includes(term));
      });
    }
    const hasResults = visible.length > 0;
    if (renderWall) renderWall(visible);
    else list.replaceChildren(...visible.map(makeCard));
    results.hidden = !hasResults;
    if (hasProductTray) list.scrollTop = 0;
    if (reset) reset.hidden = !active || hasResults || state === 'loading' || state === 'error';
    if (clearSearch) clearSearch.hidden = !searchInput?.value;
    retry.hidden = state !== 'error';
    status.hidden = Boolean(portraitWall) && hasResults;
    status.classList.toggle('sr-only', hasProductTray && hasResults);
    if (counter && totalCount) {
      totalCount.textContent = String(visible.length);
      counter.hidden = !hasResults;
      updateShownCount();
    }

    if (state === 'loading') message.textContent = 'Loading photos…';
    else if (state === 'error') message.textContent = 'The photos couldn’t load. Try again in a moment.';
    else if (hasResults) message.textContent = portraitWall ? '' : `${visible.length} ${visible.length === 1 ? 'photo' : 'photos'}`;
    else if (terms.length && categoryItems.length) message.textContent = 'No products match your search.';
    else if (active && !isHome) message.textContent = `Photos for ${selected?.textContent?.trim()} will appear here when available.`;
    else message.textContent = 'Photos of Marfs’ work will appear here as they’re added.';
  }

  function setCategory(id: string) {
    if (id === active || (id && !buttons().some(button => button.dataset.category === id))) return false;
    active = id;
    render();
    return true;
  }

  function replaceCategories(labels: [string, string][]) {
    if (!filters) return;
    const previous = buttons();
    const focusedCategory = previous.find(button => button === document.activeElement)?.dataset.category;
    const all = previous[0];
    const unique = new Map(labels);
    const available = [...unique].map(([id, label]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'filter-chip';
      button.dataset.category = id;
      button.textContent = label;
      return button;
    });
    filters.replaceChildren(all, ...available);
    filters.hidden = !available.length;
    if (!unique.has(active)) active = '';
    if (focusedCategory !== undefined) {
      (buttons().find(button => button.dataset.category === focusedCategory) ?? all).focus();
    }
  }

  const initialLabels = buttons().flatMap<[string, string]>(button => {
    const id = button.dataset.category;
    return id ? [[id, button.textContent?.trim() || id]] : [];
  });

  async function load(initializing = false) {
    if (state === 'loading') return;
    const restoreFocus = document.activeElement === retry;
    state = 'loading';
    render();
    if (restoreFocus) message.focus();

    try {
      const [result, publication] = await Promise.all([
        hasSanity ? fetchShowcase(scope) : undefined,
        usesPublishedShowcase ? loadPublication(!initializing) : undefined,
      ]);
      const base = result ? result.items.map((entry): CatalogEntry => ({
        ...entry,
        image: photoUrl(entry.image, 1440),
        thumbnail: photoUrl(entry.image, 640),
      })) : localItems;
      const labels: [string, string][] = result?.categories.length ?
        result.categories.map(({ id, label }) => [id, label]) :
        initialLabels;

      if (isHome && publication) {
        const merged = applyPublishedProducts(base, labels, publication);
        items = merged.items;
        replaceCategories(merged.categories);
      } else {
        const { photos, removed } = publishedService(publication, scope);
        items = base.filter(entry => !removed.has(scope + '/' + entry.id)).concat(photos);
        replaceCategories(labels);
      }
      state = 'ready';
    } catch {
      if (usesPublishedShowcase) items = [];
      state = 'error';
    }

    render();
    if (state === 'ready') publishCatalogData();
    if (restoreFocus && document.activeElement === message) {
      if (state === 'error') retry.focus();
      else if (hasProductTray && !results.hidden) list.focus({ preventScroll: true });
      else if (portraitWall && !results.hidden) list.querySelector('button')?.focus({ preventScroll: true });
    }
  }

  if (filters) filters.hidden = buttons().length <= 1;
  message.tabIndex = -1;
  if (search && searchInput) {
    search.hidden = false;
    searchInput.addEventListener('input', render);
    search.addEventListener('submit', (event) => {
      event.preventDefault();
      render();
    });
    clearSearch?.addEventListener('click', () => {
      searchInput.value = '';
      searchInput.focus({ preventScroll: true });
      render();
    });
  }
  filters?.addEventListener('click', (event) => {
    const button = event.target instanceof Element ? event.target.closest('button[data-category]') : null;
    if (!(button instanceof HTMLButtonElement)) return;
    const id = button.dataset.category ?? '';
    if (setCategory(id)) onCategoryChange?.(id);
  });

  reset?.addEventListener('click', () => {
    if (setCategory('')) onCategoryChange?.('');
    buttons()[0]?.focus();
  });
  retry.addEventListener('click', () => void load());
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    fullPhoto.removeAttribute('src');
    opener?.focus();
  });

  if (shownCount) {
    list.addEventListener('scroll', updateShownCount, { passive: true });
    new ResizeObserver(updateShownCount).observe(list);
  }

  if (hasSanity || usesPublishedShowcase) void load(true);
  else {
    render();
    publishCatalogData();
  }

  return {
    setCategory,
    replaceProducts(next: CatalogEntry[], labels?: [string, string][]) {
      if (dialog.open) dialog.close();
      if (labels) replaceCategories(labels);
      items = next;
      render();
    },
  };
}
