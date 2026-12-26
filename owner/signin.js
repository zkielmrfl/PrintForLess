const form = document.querySelector('.signin-form');
const password = form.elements.password;
const toggle = form.querySelector('[data-password-toggle]');
const allowedSections = new Set(['home', 'products', 'services', 'history']);

function keepDestination() {
  const section = location.hash.slice(1);
  form.elements.section.value = allowedSections.has(section) ? section : '';
  form.action = '/login' + (form.elements.section.value ? '#' + section : '');
}

window.addEventListener('hashchange', keepDestination);
keepDestination();

toggle.hidden = false;
toggle.addEventListener('click', () => {
  const visible = password.type === 'password';
  password.type = visible ? 'text' : 'password';
  toggle.textContent = visible ? 'Hide' : 'Show';
});
