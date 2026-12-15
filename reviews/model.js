// Each input tuple holds a trimmed category, brand/name pair ID, price and reviews.
export const ALL = 'All listings';

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export function categories(rows) {
  const counts = new Map();
  for (const [name] of rows) {
    if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [ALL, ...[...counts].filter(([, n]) => n >= 20)
    .sort((a, b) => b[1] - a[1]).map(([name]) => name)];
}

function sample(rows, category, grouped) {
  const matches = rows.filter(([name]) => category === ALL || category === name);
  if (!grouped) return matches.map(([, , price, reviews]) => ({ price, reviews }));
  // A name can appear in several categories. Filter before combining variants.
  const pairs = new Map();
  for (const [, id, price, reviews] of matches) {
    if (!pairs.has(id)) pairs.set(id, { prices: [], counts: [] });
    pairs.get(id).prices.push(price);
    pairs.get(id).counts.push(reviews);
  }
  return Array.from(pairs.values(), ({ prices, counts }) => ({
    price: median(prices), reviews: median(counts),
  }));
}

export function summarize(rows, category, grouped = false, log = true) {
  const points = sample(rows, category, grouped).sort((a, b) => a.price - b.price);
  const n = points.length;
  if (!n) throw new RangeError('Empty sample');
  const scale = value => log ? Math.log1p(value) : value;
  const meanX = points.reduce((s, p) => s + p.price, 0) / n;
  const meanY = points.reduce((s, p) => s + scale(p.reviews), 0) / n;
  let xx = 0, xy = 0, yy = 0;
  for (const { price, reviews } of points) {
    const dx = price - meanX, dy = scale(reviews) - meanY;
    xx += dx * dx;
    xy += dx * dy;
    yy += dy * dy;
  }
  const r = xx && yy ? xy / Math.sqrt(xx * yy) : null;
  const slope = xx ? xy / xx : 0;
  const predict = x => meanY + slope * (x - meanX);
  return {
    category, points, n, r, scale, predict,
    minPrice: points[0].price, maxPrice: points[n - 1].price,
    medianReviews: median(points.map(p => p.reviews)),
  };
}
