import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

test('sw.js precaches every app module and icon', () => {
  const sw = readFileSync('sw.js', 'utf8');
  const files = [
    ...readdirSync('src').filter(f => f.endsWith('.js')).map(f => `./src/${f}`),
    ...readdirSync('src/ui').filter(f => f.endsWith('.js')).map(f => `./src/ui/${f}`),
    './index.html', './styles.css', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './fonts/bricolage-700.woff2',
  ];
  for (const f of files) assert.ok(sw.includes(`'${f}'`), `sw.js is missing ${f}`);
});
test('manifest is valid JSON with installable fields', () => {
  const m = JSON.parse(readFileSync('manifest.webmanifest', 'utf8'));
  assert.equal(m.display, 'standalone');
  assert.ok(m.icons.some(i => i.sizes === '192x192') && m.icons.some(i => i.sizes === '512x512'));
});
test('cache name is bumped for the redesign', () => {
  assert.match(readFileSync('sw.js', 'utf8'), /const CACHE = 'ft-v3'/);
});
test('every precached file exists', () => {
  const sw = readFileSync('sw.js', 'utf8');
  const files = [...sw.matchAll(/'(\.\/[^']+)'/g)].map(m => m[1]);
  for (const f of files) assert.ok(existsSync(f), `sw.js lists ${f}, which does not exist`);
});
