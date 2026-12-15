// Regenerate the two GitHub profile graphics with node reviews/cards.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { ALL, summarize } from './model.js';

const file = name => new URL(name, import.meta.url);
const rows = JSON.parse(readFileSync(file('listings.json'), 'utf8'));

function card(category, title, color, line) {
  const { n, points, minPrice, maxPrice, scale, predict, r } = summarize(rows, category);
  if (r === null || minPrice < 0 || maxPrice > 8 ||
      points.some(p => p.reviews < 0 || p.reviews > 10000)) {
    throw new Error('Check correlations and shared axis limits before rebuilding the cards.');
  }
  // Same scales on both cards. Draw each fit only over the observed prices.
  const x = price => (58 + 314 * price / 8).toFixed(2);
  const y = scaled => (246 - 146 * scaled / scale(10000)).toFixed(2);
  const fit = `M${x(minPrice)} ${y(predict(minPrice))} L${x(maxPrice)} ${y(predict(maxPrice))}`;
  const correlation = r.toFixed(3).replace('-', '−');
  const grid = [];
  for (const count of [1, 10, 100, 1000, 10000]) {
    const top = y(scale(count));
    const label = count < 1000 ? count : count / 1000 + 'k';
    grid.push(`<path d="M58 ${top}h314"/><text x="46" y="${top}" dy="6" text-anchor="end">${label}</text>`);
  }
  for (const price of [0, 2, 4, 6, 8]) {
    grid.push(`<path d="M${x(price)} 100v146"/><text x="${x(price)}" y="269">${price}</text>`);
  }
  const dots = points.map(({ price, reviews }) =>
    `<circle cx="${x(price)}" cy="${y(scale(reviews))}" r="${n > 200 ? 2.8 : 3.6}"/>`);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="314" viewBox="0 0 400 314" role="img" aria-labelledby="title desc">
  <title id="title">${title} · price per serving and reviews</title>
  <desc id="desc">Each dot is one of ${n} listings. Price per serving ranges from ${minPrice} to ${maxPrice}. The vertical axis shows review counts on a log scale. The line fits log(1 + reviews) against price. Pearson r = ${correlation}.</desc>
  <defs>
    <linearGradient id="sky" x2="100%" y2="100%">
      <stop stop-color="#1b2d50"/><stop offset="1" stop-color="#111b36"/>
    </linearGradient>
    <style>
      .grid path { stroke: #849ac3; stroke-opacity: .24 }
      @media (prefers-reduced-motion: no-preference) {
        .fit path { stroke-dasharray: 320 320; animation: draw 1.15s ease-out both }
        @keyframes draw { from { stroke-dashoffset: 320 } to { stroke-dashoffset: 0 } }
      }
    </style>
  </defs>
  <rect x=".5" y=".5" width="399" height="313" rx="20" fill="url(#sky)" stroke="#354d73"/>
  <g font-family="Arial, sans-serif" font-size="18" fill="#fff8ec">
    <text x="21" y="42" font-size="29" font-weight="bold">${title}<tspan dx="13" font-size="19" font-weight="normal" fill="#c6d5ef">n = ${n}</tspan></text>
    <circle cx="365" cy="33" r="17" fill="${color}" fill-opacity=".14"/>
    <path d="M359 39l12-12m-11 0h11v11" fill="none" stroke="${color}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="21" y="77" fill="#e0e9fb">Reviews (log scale)</text>
    <path d="M238 70h23" stroke="${line}" stroke-width="3.5" stroke-linecap="round"/>
    <text x="378" y="78" text-anchor="end" font-size="23" font-weight="bold" fill="${color}">r = ${correlation}</text>
    <g class="grid" text-anchor="middle" fill="#c6d5ef">
      ${grid.join('\n      ')}
    </g>
    <path d="M58 100v146h314" stroke="#8fa5ce" fill="none"/>
    <text x="215" y="297" text-anchor="middle" fill="#e0e9fb">Price per serving</text>
  </g>
  <g fill="${color}" fill-opacity="${n > 200 ? 0.49 : 0.72}">
    ${dots.join('\n    ')}
  </g>
  <g class="fit" fill="none" stroke-linecap="round">
    <path d="${fit}" stroke="#111b36" stroke-width="7"/>
    <path d="${fit}" stroke="${line}" stroke-width="3.5"/>
  </g>
</svg>\n`;
}

writeFileSync(file('all.svg'), card(ALL, ALL, '#b3afff', '#e3deff'));
writeFileSync(file('whey.svg'), card('Whey Protein', 'Whey protein', '#7df2db', '#baffef'));
