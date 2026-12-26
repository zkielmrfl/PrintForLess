const pages = [...document.querySelectorAll('.owner-page')];
const links = [...document.querySelectorAll('.owner-nav a')];

function showCurrentPage() {
  const activePage = pages.find((page) => `#${page.id}` === window.location.hash) ?? pages[0];

  for (const page of pages) {
    page.hidden = page !== activePage;
  }

  for (const link of links) {
    if (link.hash === `#${activePage.id}`) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }

  document.title = `${activePage.querySelector('h1').textContent} | Marfs Owner Dashboard`;
}

window.addEventListener('hashchange', showCurrentPage);
window.addEventListener('pageshow', event => {
  if (event.persisted) location.reload();
});

document.addEventListener('visibilitychange', async () => {
  if (document.hidden) return;
  try {
    const response = await fetch('/session', { cache: 'no-store' });
    if (response.status === 401) location.replace('/login' + location.hash);
  } catch {
    // A temporary connection loss does not change the current session.
  }
});

showCurrentPage();
