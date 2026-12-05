import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('production CSP blocks inline scripts and retired proxy routes stay closed', async () => {
  const [html, nginx] = await Promise.all([
    readFile(new URL('../index.html', import.meta.url), 'utf8'),
    readFile(new URL('../nginx.conf', import.meta.url), 'utf8'),
  ]);

  assert.match(html, /<script src="\/analytics\.js"><\/script>/);
  assert.doesNotMatch(html, /<script>(?:.|\n)*?<\/script>/);
  assert.match(nginx, /script-src 'self' https:\/\/www\.googletagmanager\.com;/);
  assert.match(nginx, /script-src-attr 'none'/);
  assert.doesNotMatch(nginx, /script-src[^;]*'unsafe-inline'/);
  assert.match(nginx, /location \^~ \/v1beta\/ \{ return 404; \}/);
  assert.match(nginx, /location \^~ \/rtdb\/ \{ return 403; \}/);
  assert.match(nginx, /location \^~ \/talks\/ \{ return 403; \}/);
});

test('PWA shell is installable without caching private or user-generated API data', async () => {
  const [html, entry, manifestText, worker] = await Promise.all([
    readFile(new URL('../index.html', import.meta.url), 'utf8'),
    readFile(new URL('../index.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8'),
    readFile(new URL('../public/sw.js', import.meta.url), 'utf8'),
  ]);
  const manifest = JSON.parse(manifestText);

  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.scope, '/');
  assert.ok(manifest.icons.some(icon => icon.sizes === '192x192'));
  assert.ok(manifest.icons.some(icon => icon.purpose === 'maskable'));
  assert.match(html, /rel="manifest" href="\/manifest\.webmanifest"/);
  assert.match(html, /rel="apple-touch-icon" href="\/icon-192\.png"/);
  assert.match(entry, /serviceWorker\.register\('\/sw\.js'\)/);
  assert.match(worker, /url\.pathname\.startsWith\('\/api\/'\)/);
  assert.match(worker, /url\.pathname === '\/analytics\.js'/);
  assert.doesNotMatch(worker, /caches\.put\([^\n]*(feedback|spaces|wall|state)/i);
  const nginx = await readFile(new URL('../nginx.conf', import.meta.url), 'utf8');
  assert.match(nginx, /location = \/manifest\.webmanifest \{[\s\S]*default_type application\/manifest\+json;/);
});
