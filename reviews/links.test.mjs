import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { categories } from './model.js';
import { linkFor, readFilters } from './links.js';

const names = categories(JSON.parse(readFileSync(new URL('listings.json', import.meta.url))));
const base = 'https://e2359.github.io/portfolio/reviews/';
const defaults = { category: 'Whey Protein', grouped: false, log: true };

test('missing and unrecognized filters keep the original defaults', () => {
  assert.deepEqual(readFilters('', names), defaults);
  assert.deepEqual(readFilters('?category=unknown&group=true&log=none', names), defaults);
});

test('profile presets open the intended views', () => {
  assert.deepEqual(readFilters('?category=all', names), { ...defaults, category: 'All listings' });
  assert.deepEqual(readFilters('?category=whey', names), defaults);
  assert.deepEqual(readFilters('?category=whey&group=1', names), { ...defaults, grouped: true });
  assert.deepEqual(readFilters('?category=glutamine&log=0', names),
    { ...defaults, category: 'Glutamine', log: false });
});

test('all categories, grouping and scales survive sharing a link', () => {
  for (const category of names) {
    for (const grouped of [false, true]) {
      for (const log of [false, true]) {
        const filters = { category, grouped, log };
        const url = new URL(linkFor(base, filters));
        assert.deepEqual(readFilters(url.search, names), filters);
      }
    }
  }
});

test('changing filters removes stale flags and keeps other parameters and anchors', () => {
  const initial = base + '?src=profile&category=all&group=1&log=0#explorer';
  assert.equal(linkFor(initial, defaults), base + '?src=profile&category=whey#explorer');
});
