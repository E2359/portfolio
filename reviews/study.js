import { fetchJSON } from '../global.js';
import { categories, summarize } from './model.js';
import { linkFor, readFilters } from './links.js';

const byId = id => document.getElementById(id);
const picker = byId('category');
const group = byId('group');
const log = byId('log');
const plot = byId('plot');
const tip = byId('tip');
const format = value => value.toLocaleString('en-US', { maximumFractionDigits: 3 });
const coefficient = r => r === null ? '—' : r.toFixed(3).replace('-', '−');

function shape(tag, attrs, label) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  if (label !== undefined) node.textContent = label;
  plot.append(node);
  return node;
}

function chart(model) {
  const { points, n, minPrice, maxPrice, predict, scale } = model;
  const width = plot.clientWidth, height = plot.clientHeight;
  if (!width || !height) return;
  plot.replaceChildren();
  tip.hidden = true;
  const left = 43, right = width - 13, top = 16, bottom = height - 48;
  const limit = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8].find(v => v >= maxPrice) ?? Math.ceil(maxPrice);
  const x = price => left + (right - left) * price / limit;
  const highest = Math.max(...points.map(p => p.reviews));
  const ceiling = log.checked ? 10000 : [200, 400, 800, 1000, 2000, 3000, 4000, 5000, 10000]
    .find(v => v >= highest) ?? highest;
  const y = scaled => bottom - (bottom - top) * scaled / scale(ceiling);
  const text = (x, y, value, anchor = 'middle') =>
    shape('text', { x, y, fill: 'currentColor', 'text-anchor': anchor }, value);
  const ticks = log.checked ? [1, 10, 100, 1000, 10000] : [0, .25, .5, .75, 1].map(t => t * ceiling);
  for (const count of ticks) {
    const v = y(scale(count));
    shape('line', { x1: left, x2: right, y1: v, y2: v, class: 'grid' });
    text(left - 8, v + 4, count >= 1000 ? count / 1000 + 'k' : count, 'end');
  }
  const steps = Number.isInteger(limit) && limit % 2 && limit > 1 ? limit : 4;
  for (let i = 0; i <= steps; i++) {
    const price = limit * i / steps;
    text(x(price), bottom + 18, format(price));
  }
  text((left + right) / 2, height - 5, 'Price per serving');
  const coords = points.map(p => ({ cx: x(p.price), cy: y(scale(p.reviews)) }));
  for (const pos of coords) shape('circle', { ...pos, r: n > 200 ? 3.1 : 4.5 });
  // Clip predictions outside the displayed range, especially with raw counts.
  const defs = shape('defs', {});
  const clip = shape('clipPath', { id: 'bounds' });
  clip.append(shape('rect', { x: left, y: top, width: right - left, height: bottom - top }));
  defs.append(clip);
  shape('line', {
    x1: x(minPrice), x2: x(maxPrice), y1: y(predict(minPrice)), y2: y(predict(maxPrice)),
    class: 'trend', 'clip-path': 'url(#bounds)',
  });

  const picked = shape('circle', { class: 'picked', r: 6, visibility: 'hidden' });
  plot.setAttribute('aria-valuemax', n);
  plot.setAttribute('aria-label', model.category + ' by price per serving');
  let index = 0;
  function inspect(i, visible = true) {
    index = Math.max(0, Math.min(n - 1, i));
    const { cx, cy } = coords[index];
    const { price, reviews } = points[index];
    const label = format(price) + ' per serving · ' + format(reviews) + (reviews === 1 ? ' review' : ' reviews');
    plot.setAttribute('aria-valuenow', index + 1);
    plot.setAttribute('aria-valuetext', label);
    picked.setAttribute('cx', cx);
    picked.setAttribute('cy', cy);
    picked.setAttribute('visibility', visible ? 'visible' : 'hidden');
    tip.hidden = !visible;
    if (!visible) return;
    tip.textContent = label;
    tip.style.left = Math.max(0, Math.min(width - tip.offsetWidth, cx - tip.offsetWidth / 2)) + 'px';
    tip.style.top = (cy > tip.offsetHeight + 12 ? cy - tip.offsetHeight - 10 : cy + 10) + 'px';
  }
  inspect(0, document.activeElement === plot);
  plot.onfocus = () => inspect(index);
  plot.onblur = () => inspect(index, false);
  plot.onkeydown = event => {
    const next = { ArrowRight: index + 1, ArrowUp: index + 1, ArrowLeft: index - 1,
      ArrowDown: index - 1, Home: 0, End: n - 1, Escape: index };
    if (!Object.hasOwn(next, event.key)) return;
    event.preventDefault();
    inspect(next[event.key], event.key !== 'Escape');
  };
  plot.onpointermove = plot.onpointerdown = event => {
    const rect = plot.getBoundingClientRect();
    let nearest = 0, best = Infinity;
    coords.forEach(({ cx, cy }, i) => {
      const distance = Math.hypot(event.clientX - rect.left - cx, event.clientY - rect.top - cy);
      if (distance < best) { best = distance; nearest = i; }
    });
    inspect(nearest, best < 30);
  };
  plot.onpointerleave = event => {
    if (event.pointerType !== 'touch') inspect(index, false);
  };
}

function explorer(rows) {
  const names = categories(rows);
  const buttons = names.map(name => {
    picker.add(new Option(name, name));
    const button = document.createElement('button');
    button.className = 'compare';
    const label = document.createElement('span');
    label.textContent = name;
    const track = document.createElement('span');
    track.className = 'track';
    track.setAttribute('aria-hidden', 'true');
    const bar = document.createElement('span');
    track.append(bar);
    const value = document.createElement('span');
    value.className = 'value';
    button.append(label, track, value);
    button.onclick = () => { picker.value = name; update(); };
    byId('comparisons').append(button);
    return { button, bar, value };
  });

  let selected;
  function render() {
    const models = names.map(name => summarize(rows, name, group.checked, log.checked));
    selected = models[picker.selectedIndex];
    // Give both sides of zero the same scale, shared across all categories.
    const span = Math.max(.5, ...models.map(m => Math.abs(m.r)));
    models.forEach((model, i) => {
      const { button, value, bar } = buttons[i];
      button.setAttribute('aria-pressed', model === selected);
      value.textContent = coefficient(model.r);
      const size = Math.abs(model.r) * 50 / span;
      bar.style.width = size + '%';
      bar.style.left = (model.r < 0 ? 50 - size : 50) + '%';
      bar.className = model.r > 0 ? 'positive' : '';
    });
    byId('unit').textContent = group.checked ? 'Name pairs' : 'Listings';
    byId('size').textContent = selected.n;
    byId('median').textContent = format(selected.medianReviews);
    byId('correlation').textContent = coefficient(selected.r);
    byId('axis').textContent = log.checked ? 'Reviews · log scale' : 'Reviews · linear scale';
    chart(selected);
  }
  function update() {
    render();
    const url = linkFor(location.href, {
      category: picker.value, grouped: group.checked, log: log.checked,
    });
    history.replaceState(history.state, '', url);
  }
  const filters = readFilters(location.search, names);
  picker.value = filters.category;
  group.checked = filters.grouped;
  log.checked = filters.log;
  for (const control of [picker, group, log]) control.onchange = update;
  byId('explorer').hidden = false;
  render();
  new ResizeObserver(() => chart(selected)).observe(plot);
}

const loading = byId('loading');
loading.hidden = false;
try {
  explorer(await fetchJSON('./listings.json'));
  loading.hidden = true;
} catch (error) {
  console.error(error);
  byId('explorer').hidden = true;
  loading.textContent = 'The interactive chart is unavailable. The comparison and source code are below.';
  const image = new Image();
  image.src = 'preview.svg';
  image.alt = 'Price and log review counts show almost no association overall and a negative association for whey protein.';
  loading.after(image);
}
