import '../global.js';

// Follow the site theme until someone chooses a sky for this illustration.
const systemDark = matchMedia('(prefers-color-scheme: dark)');
const theme = document.querySelector('.color-scheme select');
const source = document.querySelector('#landscape source');
const controls = document.querySelector('.scenes');
const choices = controls.querySelectorAll('button');
const scene = document.querySelector('#landscape');
const story = document.getElementById('story');
const result = document.getElementById('result');
const toggle = document.getElementById('decode');
const label = document.getElementById('decode-label');

function updateSky(selected) {
  const dark = theme.value === 'dark' || (theme.value === 'light dark' && systemDark.matches);
  const sky = selected ?? (dark ? 'night' : 'sunset');
  source.media = sky === 'night' ? 'all' : 'not all';
  for (const choice of choices) {
    choice.setAttribute('aria-pressed', String(choice.dataset.sky === sky));
  }
}

const answerURL = new URL('./answer.svg', import.meta.url);
let answerFile;
let activeURL;
let version = 0;

function showCoast() {
  version++;
  result.hidden = story.hidden = true;
  result.replaceChildren();
  scene.hidden = false;
  toggle.setAttribute('aria-expanded', 'false');
  label.textContent = 'Reveal the 130 lights';
  if (activeURL) URL.revokeObjectURL(activeURL);
  activeURL = null;
}

async function reveal() {
  const current = ++version;
  toggle.setAttribute('aria-expanded', 'true');
  label.textContent = 'Back to the coast';
  story.hidden = false;
  try {
    // A fresh image URL restarts the animation on replay. Keep the SVG isolated
    // in an image so its styles cannot affect the rest of the page.
    answerFile ??= fetch(answerURL).then(response => {
      if (!response.ok) throw new Error('Could not load the answer');
      return response.blob();
    });
    const blob = await answerFile;
    if (current !== version) return;
    const image = new Image();
    image.alt = 'Predicting a pass for all 130 students scored 88.46% accuracy. Dots show 115 passes and crosses show 15 failures.';
    image.src = activeURL = URL.createObjectURL(blob);
    await image.decode();
    if (current !== version) return;
    result.replaceChildren(image);
    result.hidden = false;
    scene.hidden = true;
  } catch {
    if (current !== version) return;
    // The plain-language answer and link stay available if the image fails.
    answerFile = null;
  }
}

toggle.addEventListener('click', () => story.hidden ? reveal() : showCoast());
for (const button of choices) {
  button.addEventListener('click', () => {
    updateSky(button.dataset.sky);
    showCoast();
  });
}

theme.addEventListener('input', () => updateSky());
systemDark.addEventListener('change', () => updateSky());
updateSky();
controls.hidden = toggle.hidden = false;
if (location.hash === '#lights') {
  // Allow visitors arriving from the README to see the scene before it resolves.
  const initial = version;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  setTimeout(() => { if (initial === version) reveal(); }, reduced ? 0 : 1000);
}
