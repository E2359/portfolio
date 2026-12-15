import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ALL, categories, summarize } from './model.js';

const rows = JSON.parse(readFileSync(new URL('listings.json', import.meta.url)));
// Independently calculated in Python. Category, grouped, n, max price,
// median review count, correlation with log1p(count), correlation with count.
const expected = [
  ["All listings", false, 821, 7.99, 95, -0.00742593, -0.01014417],
  ["All listings", true, 604, 4.335, 59.5, -0.01358817, -0.0154534],
  ["Whey Protein", false, 92, 4.2, 257, -0.39263922, -0.39316583],
  ["Whey Protein", true, 57, 4.2, 153, -0.30230937, -0.30867763],
  ["BCAAs", false, 46, 1.4, 195.5, 0.11031128, 0.07434205],
  ["BCAAs", true, 33, 1.4, 176, 0.18808231, 0.05731915],
  ["Creatine Monohydrate", false, 40, 0.72, 191, -0.16612667, -0.09781009],
  ["Creatine Monohydrate", true, 22, 0.72, 138.5, -0.16180476, -0.10986549],
  ["Amino Acids", false, 38, 2.16, 424, 0.11411742, 0.2023433],
  ["Amino Acids", true, 21, 1.485, 79, -0.05137363, 0.00096856],
  ["Whey Protein Isolate", false, 34, 3.85, 521, -0.19899814, -0.0271749],
  ["Whey Protein Isolate", true, 21, 3.85, 92, -0.39064721, -0.14947578],
  ["Improve Workout Products", false, 31, 3.5, 549, 0.17525336, 0.10930088],
  ["Improve Workout Products", true, 22, 1.96, 331.5, 0.26473358, 0.29274636],
  ["Build Muscle Products", false, 30, 3.31, 385, -0.21265418, -0.07892834],
  ["Build Muscle Products", true, 18, 3.31, 288, -0.28188719, -0.10924139],
  ["Caffeine", false, 27, 2.8, 67, -0.05329471, -0.08228731],
  ["Caffeine", true, 25, 2.8, 66, -0.04710221, -0.08598558],
  ["Glutamine", false, 25, 2.27, 87, 0.18532653, 0.07421724],
  ["Glutamine", true, 16, 2.085, 59.5, 0.17067782, 0.08492617],
  ["Beta-Alanine", false, 23, 4.25, 146, 0.04759331, -0.04880668],
  ["Beta-Alanine", true, 19, 3.71, 130, 0.14264498, 0.01464176],
];

test('include unlabelled listings in the catalog only', () => {
  assert.equal(rows.filter(([name]) => !name).length, 155);
  assert.deepEqual(categories(rows), [...new Set(expected.map(([name]) => name))]);
});

for (const [name, grouped, n, maxPrice, medianReviews, logR, rawR] of expected) {
  test(name + (grouped ? ' by brand and name' : ' by listing'), () => {
    for (const log of [true, false]) {
      const model = summarize(rows, name, grouped, log);
      assert.equal(model.n, n);
      assert.equal(model.medianReviews, medianReviews);
      assert.ok(Math.abs(model.maxPrice - maxPrice) < 1e-10);
      assert.ok(Math.abs(model.r - (log ? logR : rawR)) < 1e-7);
      const residual = model.points.reduce((s, p) =>
        s + model.scale(p.reviews) - model.predict(p.price), 0);
      assert.ok(Math.abs(residual / n) < 1e-8);
    }
  });
}

test('filter before grouping and handle constant samples', () => {
  const tiny = [['A', 1, 1, 2], ['A', 1, 3, 2], ['B', 1, 5, 2]];
  assert.equal(summarize(tiny, 'A', true).maxPrice, 2);
  assert.equal(summarize(tiny, ALL, true).maxPrice, 3);
  assert.equal(summarize(tiny, ALL).r, null);
  assert.throws(() => summarize(tiny, 'C'), RangeError);
});
