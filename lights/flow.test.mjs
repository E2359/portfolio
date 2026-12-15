import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readCutoff, evaluate, layout, rivers } from './flow.js';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const bins = JSON.parse(read('bins.json'));

test('profile links, challenge and all-or-none alternatives', () => {
  for (const [cutoff, expected] of [
    [5, [0, 15, 0, 115]], [10, [6, 9, 6, 109]], [11.5, [9, 6, 21, 94]],
    [12, [11, 4, 41, 74]], [15, [15, 0, 115, 0]],
  ]) {
    const values = evaluate(bins, readCutoff('?cutoff=' + cutoff));
    assert.deepEqual(Object.values(values), expected);
  }
});

test('the model flags strictly below the cutoff, with no tie splitting', () => {
  assert.deepEqual(evaluate([[97, 0, 1], [98, 2, 3], [100, 5, 7]], 98),
    { caught: 1, missed: 10, falseAlarm: 0, correctPass: 7 });
});

test('invalid and missing parameters default to 10', () => {
  for (const query of ['', '0', 'nan', '15.1', '11.01', '7e300', '<img>']) {
    assert.equal(readCutoff('?cutoff=' + query), 100);
  }
  assert.equal(readCutoff(''), 100);
});

test('all 101 cutoffs conserve every case, with nondecreasing flags', () => {
  let last = { caught: 0, falseAlarm: 0 };
  for (let cutoff = 50; cutoff <= 150; cutoff++) {
    assert.equal(readCutoff('?cutoff=' + cutoff / 10), cutoff);
    const result = evaluate(bins, cutoff);
    const { caught, missed, falseAlarm, correctPass } = result;
    assert.equal(caught + missed, 15);
    assert.equal(falseAlarm + correctPass, 115);
    assert.ok(caught >= last.caught && falseAlarm >= last.falseAlarm);
    last = result;
    for (const [width, height] of [[147, 180], [664, 256]]) {
      const data = layout(result, height);
      const markup = rivers(data, width);
      assert.equal(markup.match(/<circle /g).length, 130);
      assert.doesNotMatch(markup, /NaN|Infinity|undefined/);
      for (const band of data.bands) {
        assert.equal(band.size, result[band.id] * data.unit);
        assert.ok(band.from >= 0 && band.to >= 0);
        assert.ok(Math.max(band.from, band.to) + band.size <= height);
      }
      assert.deepEqual(data.nodes.map(node => node.n), [15, 115, caught + falseAlarm, missed + correctPass]);
      for (const col of ['from', 'to']) {
        const ordered = data.bands.filter(v => v.n).sort((a, b) => a[col] - b[col]);
        for (let i = 1; i < ordered.length; i++) {
          const previous = ordered[i-1];
          assert.ok(previous[col] + previous.size <= ordered[i][col] + 1e-8);
        }
      }
    }
  }
});

test('the GitHub images match the live geometry with reduced-motion support', () => {
  for (const cutoff of [10, 12]) {
    const svg = read('below-' + cutoff + '.svg');
    assert.ok(svg.includes(rivers(layout(evaluate(bins, cutoff * 10), 248), 616)));
    assert.match(svg, /prefers-reduced-motion:no-preference/);
    assert.doesNotMatch(svg, /<script|href=/);
  }
});
