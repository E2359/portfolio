// Resolve paths from this module so the same build works at / and /portfolio/.
const root = new URL('./', import.meta.url);

export async function fetchJSON(url) {
  try {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching or parsing JSON data:', error);
    throw error;
  }
}

function projectLink(href, label) {
  const link = document.createElement('a');
  const url = new URL(href, root);
  if (url.protocol !== 'https:' && url.origin !== location.origin) {
    throw new Error('Invalid project URL');
  }
  link.href = url.href;
  link.textContent = label;
  return link;
}

export function renderProjects(projects, container, headingLevel = 'h2') {
  const cards = document.createDocumentFragment();

  for (const project of projects) {
    const card = document.createElement('article');
    const image = document.createElement('img');
    image.src = new URL(project.image, root);
    image.alt = project.alt;
    image.width = 460;
    image.height = 260;

    const meta = document.createElement('p');
    meta.className = 'project-year';
    meta.textContent = [project.year, project.tools].join('  /  ');
    const heading = document.createElement(headingLevel === 'h3' ? 'h3' : 'h2');
    heading.append(projectLink(project.url, project.title));
    const summary = document.createElement('p');
    summary.textContent = project.description;

    const links = document.createElement('div');
    links.className = 'project-links';
    for (const [label, href] of Object.entries(project.links)) {
      const link = projectLink(href, label);
      link.setAttribute('aria-label', label + ' · ' + project.title);
      links.append(link);
    }

    card.append(image, meta, heading, summary, links);
    cards.append(card);
  }
  container.replaceChildren(cards);
}

export async function fetchGithubData(username) {
  return fetchJSON(`https://api.github.com/users/${encodeURIComponent(username)}`);
}

const pages = [
  { url: '', title: 'Home' },
  { url: 'projects/', title: 'Projects' },
  { url: 'meta/', title: 'Code history' },
  { url: 'contact/', title: 'Contact' },
  { url: 'resume/', title: 'Résumé' },
  { url: 'https://github.com/E2359', title: 'GitHub ↗' },
];

const nav = document.createElement('nav');
nav.setAttribute('aria-label', 'Main navigation');
document.body.prepend(nav);

for (const page of pages) {
  const url = new URL(page.url, root);
  const link = document.createElement('a');

  link.href = url.href;
  link.textContent = page.title;

  const isCurrent =
    link.host === location.host && link.pathname === location.pathname;
  link.classList.toggle('current', isCurrent);
  if (isCurrent) {
    link.setAttribute('aria-current', 'page');
  }

  if (link.host !== location.host) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }

  nav.append(link);
}

nav.insertAdjacentHTML(
  'beforeend',
  `<label class="color-scheme">
    <select aria-label="Choose color theme">
      <option value="light dark">System</option>
      <option value="light">Light</option>
      <option value="dark">Dark</option>
    </select>
  </label>`,
);

const themeSelect = document.querySelector('.color-scheme select');

function setColorScheme(colorScheme) {
  document.documentElement.style.setProperty('color-scheme', colorScheme);
  themeSelect.value = colorScheme;
}

const savedColorScheme = localStorage.getItem('colorScheme');
if (savedColorScheme) {
  setColorScheme(savedColorScheme);
}

themeSelect.addEventListener('input', (event) => {
  const colorScheme = event.target.value;
  setColorScheme(colorScheme);
  localStorage.setItem('colorScheme', colorScheme);
});

const contactForm = document.querySelector('form[action^="mailto:"]');

contactForm?.addEventListener('submit', (event) => {
  event.preventDefault();

  const data = new FormData(contactForm);
  const query = Array.from(data, ([name, value]) =>
    `${encodeURIComponent(name)}=${encodeURIComponent(value)}`,
  ).join('&');

  location.href = `${contactForm.action}?${query}`;
});
