import { fetchShowcase, hasSanity, photoUrl, type ShowcaseEntry } from './sanity';
import { hasOwnerShowcase, loadPublication, publishedService } from './published-showcase';

export interface SamplePhoto {
  id?: string;
  src: string;
  alt: string;
}

export interface BulkSample {
  title: string;
  description?: string;
  thumbnail: string;
  photos: SamplePhoto[];
}

const dwellTime = 3500;

function toSample(entry: ShowcaseEntry): BulkSample {
  const images = new Map([entry, ...(entry.gallery ?? [])].map(photo => [photo.image.href, photo]));
  return {
    title: entry.title,
    description: entry.description,
    thumbnail: photoUrl(entry.image, 560),
    photos: [...images.values()].map(photo => ({
      src: photoUrl(photo.image, 1440),
      alt: photo.alt || entry.title,
    })),
  };
}

export function mountBulkSamples(root: HTMLElement) {
  const grid = root.querySelector<HTMLUListElement>('[data-bulk-sample-grid]')!;
  const cardTemplate = root.querySelector<HTMLTemplateElement>('[data-bulk-card-template]')!;
  const status = root.querySelector<HTMLElement>('[data-bulk-status]')!;
  const message = root.querySelector<HTMLElement>('[data-bulk-message]')!;
  const retry = root.querySelector<HTMLButtonElement>('[data-bulk-retry]')!;
  const dialog = root.querySelector<HTMLDialogElement>('[data-bulk-dialog]')!;
  const title = dialog.querySelector<HTMLElement>('[data-bulk-dialog-title]')!;
  const description = dialog.querySelector<HTMLElement>('[data-bulk-dialog-description]')!;
  const stage = dialog.querySelector<HTMLElement>('[data-bulk-stage]')!;
  const controls = dialog.querySelector<HTMLElement>('[data-bulk-controls]')!;
  const position = dialog.querySelector<HTMLElement>('[data-bulk-position]')!;
  const play = dialog.querySelector<HTMLButtonElement>('[data-bulk-play]')!;
  const announcement = dialog.querySelector<HTMLElement>('[data-bulk-announcement]')!;
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');

  const localSamples: BulkSample[] = JSON.parse(root.dataset.localSamples ?? '[]');
  let samples = localSamples;
  let photos: SamplePhoto[] = [];
  let currentIndex = 0;
  let playing = false;
  let timer = 0;
  let slideMotion: Animation[] = [];
  let opener: HTMLAnchorElement | undefined;

  function stopSlide() {
    slideMotion.forEach(animation => animation.cancel());
    slideMotion = [];
  }

  function showPhoto(index: number, direction = 0, announce = false) {
    const previous = stage.lastElementChild;
    stopSlide();
    currentIndex = (index + photos.length) % photos.length;
    const photo = photos[currentIndex];
    const image = new Image();
    image.alt = photo.alt;
    image.decoding = 'async';
    image.src = photo.src;

    if (previous && direction !== 0 && !motionPreference.matches) {
      previous.setAttribute('aria-hidden', 'true');
      stage.replaceChildren(previous, image);
      const offset = direction * 100;
      const options: KeyframeAnimationOptions = {
        duration: 430, easing: 'cubic-bezier(.23, .72, .27, 1)', fill: 'both',
      };
      const out = previous.animate([{ translate: '0' }, { translate: `${offset}%` }], options);
      const into = image.animate([{ translate: `${-offset}%` }, { translate: '0' }], options);
      slideMotion = [out, into];
      into.onfinish = () => {
        if (slideMotion[1] !== into) return;
        previous.remove();
        stopSlide();
      };
    } else {
      stage.replaceChildren(image);
    }

    const label = `Photo ${currentIndex + 1} of ${photos.length}`;
    position.textContent = label;
    if (announce) announcement.textContent = label;
    if (photos.length > 1) {
      const nextPhoto = new Image();
      nextPhoto.src = photos[(currentIndex + 1) % photos.length].src;
    }
  }

  function queueRotation() {
    window.clearTimeout(timer);
    if (!dialog.open || !playing || photos.length < 2 || motionPreference.matches || document.hidden) return;
    timer = window.setTimeout(() => {
      showPhoto(currentIndex + 1, 1);
      queueRotation();
    }, dwellTime);
  }

  function updatePlayButton() {
    play.hidden = motionPreference.matches;
    play.textContent = playing ? 'Pause' : 'Play';
    play.setAttribute('aria-label', playing ? 'Pause automatic photos' : 'Play automatic photos');
  }

  function step(direction: number) {
    if (photos.length < 2) return;
    showPhoto(currentIndex + direction, direction, true);
    queueRotation();
  }

  grid.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('[data-bulk-index]') : null;
    const sample = samples[Number(link?.dataset.bulkIndex)];
    if (!link || !sample?.photos.length || typeof dialog.showModal !== 'function') return;

    event.preventDefault();
    opener = link;
    photos = sample.photos;
    title.textContent = sample.title;
    description.textContent = sample.description ?? '';
    description.hidden = !sample.description;
    controls.hidden = photos.length < 2;
    playing = !motionPreference.matches;
    updatePlayButton();
    showPhoto(0);
    dialog.showModal();
    queueRotation();
  });

  play.addEventListener('click', () => {
    playing = !playing;
    updatePlayButton();
    queueRotation();
  });

  controls.querySelectorAll<HTMLButtonElement>('[data-bulk-direction]').forEach(button => {
    button.addEventListener('click', () => step(Number(button.dataset.bulkDirection)));
  });

  dialog.addEventListener('keydown', event => {
    if (photos.length < 2 || (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft')) return;
    event.preventDefault();
    step(event.key === 'ArrowRight' ? 1 : -1);
  });

  dialog.querySelector('[data-bulk-close]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    window.clearTimeout(timer);
    stopSlide();
    stage.replaceChildren();
    announcement.textContent = '';
    photos = [];
    opener?.focus({ preventScroll: true });
    opener = undefined;
  });
  document.addEventListener('visibilitychange', queueRotation);
  motionPreference.addEventListener('change', () => {
    if (motionPreference.matches) {
      playing = false;
      const active = stage.lastElementChild;
      stopSlide();
      if (active) stage.replaceChildren(active);
    }
    updatePlayButton();
    queueRotation();
  });

  function addSampleCard(sample: BulkSample, index: number) {
    const card = cardTemplate.content.cloneNode(true) as DocumentFragment;
    const link = card.querySelector<HTMLAnchorElement>('a')!;
    link.dataset.bulkIndex = String(index);
    link.href = sample.photos[0].src;
    card.querySelector<HTMLImageElement>('[data-bulk-cover]')!.src = sample.thumbnail;
    card.querySelector<HTMLElement>('[data-bulk-title]')!.textContent = sample.title;
    return card;
  }

  async function loadSamples(force = false) {
    retry.disabled = true;
    message.textContent = 'Loading bulk order samples…';
    try {
      const scope = 'bulk-and-custom-orders';
      const [result, publication] = await Promise.all([
        hasSanity ? fetchShowcase(scope) : undefined,
        loadPublication(force),
      ]);
      const { removed, photos } = publishedService(publication, scope);
      const base = result ? result.items.map(toSample) : localSamples;
      samples = base.flatMap(sample => {
        const remaining = sample.photos.filter(photo => !photo.id || !removed.has(photo.id));
        if (!remaining.length) return [];
        return [{ ...sample, photos: remaining, thumbnail: remaining[0] === sample.photos[0] ? sample.thumbnail : remaining[0].src }];
      });
      samples.push(...photos.map(photo => ({
        title: photo.title,
        thumbnail: photo.thumbnail,
        photos: [{ src: photo.image, alt: photo.title }],
      })));
      grid.replaceChildren(...samples.map(addSampleCard));
      grid.hidden = samples.length === 0;
      status.hidden = samples.length > 0;
      retry.hidden = true;
      message.textContent = 'Photos of Marfs’ work will appear here as they’re added.';
    } catch {
      grid.hidden = true;
      status.hidden = false;
      message.textContent = 'The bulk order samples couldn’t load. Try again in a moment.';
      retry.hidden = false;
    } finally {
      retry.disabled = false;
    }
  }

  if (hasSanity || hasOwnerShowcase) {
    retry.addEventListener('click', () => void loadSamples(true));
    void loadSamples();
  }
}
