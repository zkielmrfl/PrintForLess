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
