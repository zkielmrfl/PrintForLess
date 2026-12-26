import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { openShowcase, PublishError } from './showcase-store.mjs';

const passwordKey = promisify(scrypt);
const passwordCost = { N: 2 ** 16, r: 8, p: 2, maxmem: 80 * 1024 * 1024 };
const credentialFile = new URL('./.env.local', import.meta.url);
const lifetime = 8 * 60 * 60;
const sections = new Set(['home', 'products', 'services', 'history']);
const publicFiles = new Set([
  '/sidebar.css', '/signin.css', '/signin.js', '/favicon-dark.png', '/marfs-logo.jpg', '/folded-paper.webp',
]);
const ownerFiles = new Set([
  '/home.css', '/products.css', '/services.css', '/history.css',
  '/navigation.js', '/home-overview.js', '/overview.js', '/products.js',
  '/services-overview.js', '/history.js', '/product-drafts.js', '/publish.js',
]);
const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
};

async function setup() {
  const password = randomBytes(24).toString('base64url');
  const salt = randomBytes(16);
  const key = await passwordKey(password, salt, 32, passwordCost);
  try {
    await writeFile(credentialFile, 'OWNER_USERNAME=owner\nOWNER_PASSWORD_HASH=' +
      salt.toString('hex') + ':' + key.toString('hex') + '\n', { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    console.error('An owner configuration already exists at owner/.env.local.');
    process.exitCode = 1;
    return;
  }
  console.log('Owner username: owner\nOwner password: ' + password);
  console.log('Save this password now. The server stores only its hash.');
}

function readOrigin(value, name) {
  const url = new URL(value);
  if (!['http:', 'https:'].includes(url.protocol) || !/^(?:[a-z0-9._-]+|\[[0-9a-f:.]+\])$/i.test(url.hostname) ||
      url.username || url.password ||
      url.pathname !== '/' || url.search || url.hash) {
    throw new Error(name + ' must be an HTTP or HTTPS origin.');
  }
  return url;
}

function isLoopback(host) {
  return ['127.0.0.1', 'localhost', '::1', '[::1]'].includes(host);
}

function readSettings() {
  try {
    process.loadEnvFile(credentialFile);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  const port = Number(process.env.PORT ?? 4322);
  const host = process.env.OWNER_HOST || '127.0.0.1';
  const origin = readOrigin(process.env.OWNER_ORIGIN || 'http://127.0.0.1:' + port, 'OWNER_ORIGIN');
  const local = isLoopback(origin.hostname);
  const secure = origin.protocol === 'https:';
  if (!secure && (!local || !isLoopback(host))) {
    throw new Error('Configure an HTTPS OWNER_ORIGIN for network access.');
  }

  const username = process.env.OWNER_USERNAME || 'owner';
  const hash = process.env.OWNER_PASSWORD_HASH;
  if (hash && !/^[0-9a-f]{32}:[0-9a-f]{64}$/i.test(hash)) {
    throw new Error('OWNER_PASSWORD_HASH must contain the salt and hash created by setup.');
  }
  if (!hash && !local) throw new Error('Set OWNER_PASSWORD_HASH before serving the dashboard.');
  const [salt, key] = (hash ?? '').split(':').map(value => Buffer.from(value, 'hex'));
  const publicSite = readOrigin(process.env.OWNER_PUBLIC_SITE_ORIGIN ||
    (local ? 'http://127.0.0.1:4321' : origin.origin), 'OWNER_PUBLIC_SITE_ORIGIN');

  const showcaseFile = process.env.OWNER_DATA_DIR && resolve(process.env.OWNER_DATA_DIR, 'showcase.sqlite');
  return { port, host, origin, secure, publicSite, username, salt, key, loadLocalCredentials: local, showcaseFile };
}

function sameOrigin(request, origin) {
  const source = request.headers.origin;
  if (source) return source === origin;
  try {
    return new URL(request.headers.referer).origin === origin;
  } catch {
    return false;
  }
}

async function readBody(request, contentType, limit) {
  if (request.headers['content-type']?.split(';')[0] !== contentType || Number(request.headers['content-length']) > limit) {
    request.resume();
    return null;
  }
  const chunks = [];
  let size = 0;
  for await (const bytes of request.iterator({ destroyOnReturn: false })) {
    size += bytes.length;
    if (size > limit) {
      request.resume();
      return null;
    }
    chunks.push(bytes);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function readCredentials(request) {
  const body = await readBody(request, 'application/x-www-form-urlencoded', 4096);
  return body === null ? null : new URLSearchParams(body);
}

function json(response, status, value) {
  send(response, status, JSON.stringify(value), 'application/json; charset=utf-8');
}

function send(response, status, body = '', type = 'text/plain; charset=utf-8') {
  response.writeHead(status, { 'Content-Type': type });
  response.end(body);
}

function redirect(response, target) {
  response.writeHead(303, { Location: target });
  response.end();
}

export function createOwnerHandler(settings = readSettings()) {
  const { origin, publicSite, secure, loadLocalCredentials } = settings;
  let { username, salt, key } = settings;
  const cookieName = secure ? '__Host-marfs-owner' : 'marfs-owner';
  const sessions = new Map();
  const policy = [
    "default-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'",
    "img-src 'self' blob: data: " + publicSite.origin,
    "connect-src 'self' " + publicSite.origin,
    "frame-src 'self' " + publicSite.origin,
  ].join('; ');
  let attempts = 0;
  let attemptWindow = 0;
  let verifying = false;
  let showcase;

  function content() {
    showcase ??= openShowcase(settings.showcaseFile);
    return showcase;
  }

  async function publish(request, response, session) {
    if (!session || !sameOrigin(request, origin.origin)) {
      request.resume();
      return json(response, session ? 403 : 401, { error: 'Log in to publish changes from the Owner dashboard.' });
    }
    const body = await readBody(request, 'application/json', 32 * 1024 * 1024);
    if (body === null) return json(response, 413, { error: 'Publish a smaller batch of images.' });

    try {
      content().publish(JSON.parse(body));
    } catch (error) {
      if (error instanceof SyntaxError || error instanceof PublishError) return json(response, 400, { error: error.message });
      throw error;
    }
    return json(response, 200, { published: true });
  }

  function sessionCookie(token, age) {
    return cookieName + '=' + token + '; Max-Age=' + age + '; Path=/; HttpOnly; SameSite=Lax' +
      (secure ? '; Secure' : '');
  }

  function currentSession(request) {
    const cookie = request.headers.cookie ?? '';
    const token = cookie.split(/;\s*/).find(part => part.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
    if (!token || !sessions.has(token)) return null;
    if (sessions.get(token) > Date.now()) return token;
    sessions.delete(token);
    return null;
  }

  async function showSignIn(response, status = 200, message = '') {
    const template = await readFile(new URL('./signin.html', import.meta.url), 'utf8');
    const unavailable = !key ? 'Run npm run setup from the owner folder, then reload this page.' : '';
    const feedback = message || unavailable;
    const html = template
      .replace('<!-- signin-feedback -->', feedback ? '<p class="signin-feedback" role="alert">' + feedback + '</p>' : '')
      .replace('data-signin-fields', key ? '' : 'disabled');
    send(response, status, html, 'text/html; charset=utf-8');
  }

  async function signIn(request, response, previousSession) {
    if (!key) {
      request.resume();
      return showSignIn(response, 503);
    }

    const fields = await readCredentials(request);
    if (!fields) return showSignIn(response, 400, 'Could not read this login request. Try again.');
    const password = fields.get('password') ?? '';
    const suppliedUsername = fields.get('username')?.trim() ?? '';
    if (!password || Buffer.byteLength(password) > 512 || !suppliedUsername || suppliedUsername.length > 100) {
      return showSignIn(response, 401, 'The username or password is incorrect.');
    }

    const now = Date.now();
    if (now >= attemptWindow) {
      attemptWindow = now + 60_000;
      attempts = 0;
    }
    if (verifying || attempts >= 8) {
      response.setHeader('Retry-After', verifying ? 1 : Math.ceil((attemptWindow - now) / 1000));
      return showSignIn(response, 429, verifying ? 'Another login is in progress. Try again in a moment.' :
        'Too many login attempts. Try again in a minute.');
    }

    attempts++;
    verifying = true;
    let candidate;
    try {
      candidate = await passwordKey(password, salt, key.length, passwordCost);
    } finally {
      verifying = false;
    }
    const passwordMatches = timingSafeEqual(key, candidate);
    const usernameMatches = timingSafeEqual(
      createHash('sha256').update(username).digest(),
      createHash('sha256').update(suppliedUsername).digest(),
    );
    if (!passwordMatches || !usernameMatches) {
      return showSignIn(response, 401, 'The username or password is incorrect.');
    }

    attempts = 0;
    for (const [token, expires] of sessions) {
      if (expires <= Date.now()) sessions.delete(token);
    }
    sessions.delete(previousSession);
    const token = randomBytes(32).toString('base64url');
    sessions.set(token, Date.now() + lifetime * 1000);
    response.setHeader('Set-Cookie', sessionCookie(token, lifetime));
    const section = fields.get('section');
    redirect(response, sections.has(section) ? '/#' + section : '/');
  }

  async function handle(request, response) {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'same-origin');
    response.setHeader('Content-Security-Policy', policy);
    if (!secure && !isLoopback(request.socket.remoteAddress?.replace(/^::ffff:/, ''))) {
      return send(response, 403, 'Local Owner login requires a loopback connection.');
    }
    if (request.headers.host !== origin.host) return send(response, 421, 'Use ' + origin.origin + ' to open the Owner dashboard.');

    const path = new URL(request.url, origin).pathname;
    const session = currentSession(request);

    if (request.method === 'POST' && (path === '/login' || path === '/logout')) {
      if (!sameOrigin(request, origin.origin)) return send(response, 403, 'This request must come from the Owner dashboard.');
      if (path === '/login') return signIn(request, response, session);
      request.resume();
      sessions.delete(session);
      response.setHeader('Set-Cookie', sessionCookie('', 0));
      return redirect(response, '/login');
    }
    if (path === '/api/showcase/publish' && request.method === 'POST') return publish(request, response, session);
    if (!['GET', 'HEAD'].includes(request.method)) return send(response, 405, 'Method not allowed.');
    if (path === '/api/showcase') {
      response.setHeader('Access-Control-Allow-Origin', '*');
      return json(response, 200, content().snapshot());
    }
    if (path === '/api/showcase/history') {
      if (!session) return json(response, 401, { error: 'Log in to view publication history.' });
      return json(response, 200, content().history());
    }
    if (path.startsWith('/media/')) {
      const [, , part, id, ...rest] = path.split('/');
      const photo = id && !rest.length ? content().photo(part, id) : undefined;
      if (!photo?.image) return send(response, 404, 'Photo not found.');
      return send(response, 200, photo.image, photo.mime);
    }
    if (path === '/session') return send(response, session ? 204 : 401);
    if (path === '/login') {
      if (session) return redirect(response, '/');
      if (!key && loadLocalCredentials && existsSync(credentialFile)) {
        ({ username, salt, key } = readSettings());
      }
      return showSignIn(response);
    }
    if (path === '/' || path === '/index.html') {
      if (!session) return redirect(response, '/login');
      const template = await readFile(new URL('./index.html', import.meta.url), 'utf8');
      return send(response, 200, template.replace('data-catalog-origin=""', 'data-catalog-origin="' +
        publicSite.origin + '"'), 'text/html; charset=utf-8');
    }
    if (!publicFiles.has(path)) {
      if (!ownerFiles.has(path)) return send(response, 404, 'Page not found.');
      if (!session) return send(response, 401, 'Log in to access the Owner dashboard.');
    }

    const file = await readFile(new URL('.' + path, import.meta.url));
    send(response, 200, file, contentTypes[path.slice(path.lastIndexOf('.'))]);
  }

  return (request, response) => {
    handle(request, response).catch(error => {
      console.error('Owner request failed:', error.message);
      if (!response.headersSent) send(response, 500, 'The Owner dashboard could not handle this request.');
      else response.destroy();
    });
  };
}

if (import.meta.main) {
  if (process.argv[2] === '--setup') {
    await setup();
  } else {
    const settings = readSettings();
    const server = createServer({ headersTimeout: 10_000, requestTimeout: 15_000 }, createOwnerHandler(settings));
    server.listen(settings.port, settings.host, () => {
      console.log('Owner dashboard ' + settings.origin.origin);
      if (!settings.key) console.log('Run npm run setup from the owner folder to create your Owner account.');
    });
  }
}
