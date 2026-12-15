import { ALL } from './model.js';

const DEFAULT = 'Whey Protein';

function slug(category) {
  if (category === ALL) return 'all';
  if (category === DEFAULT) return 'whey';
  return category.toLowerCase().replaceAll(' ', '-');
}

export function readFilters(search, names) {
  const params = new URLSearchParams(search);
  const key = params.get('category');
  return {
    category: names.find(name => slug(name) === key) ??
      (names.includes(DEFAULT) ? DEFAULT : ALL),
    grouped: params.get('group') === '1',
    log: params.get('log') !== '0',
  };
}

export function linkFor(href, { category, grouped, log }) {
  const url = new URL(href);
  const params = url.searchParams;
  params.set('category', slug(category));
  if (grouped) params.set('group', '1');
  else params.delete('group');
  if (log) params.delete('log');
  else params.set('log', '0');
  return url.href;
}
