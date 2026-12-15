import { fetchJSON } from '../global.js';
import { evaluate, layout, motionCSS, readCutoff, rivers } from './flow.js';

const byId = id => document.getElementById(id);
const chart = byId('chart');
const slider = byId('cutoff');
const motion = byId('motion');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const presets = document.querySelectorAll('[data-value]');
const counts = document.querySelectorAll('[data-key]');

function progress({ caught, falseAlarm }) {
  if (caught >= 9 && falseAlarm <= 25) return 'Solved! You caught ' + caught + ' failures with ' + falseAlarm + ' false alarms.';
  if (caught < 9) return 'Raise the cutoff to catch ' + (9 - caught) + ' more.';
  return 'Lower the cutoff to avoid at least ' + (falseAlarm - 25) + ' false alarms.';
}

function explain(result, key) {
  const { caught, missed, falseAlarm, correctPass } = result;
  const flagged = caught + falseAlarm;
  const notes = {
    caught: `The model flagged ${caught} of the 15 students who failed.`,
    missed: `The model missed ${missed} of the 15 students who failed.`,
    falseAlarm: `The model flagged ${falseAlarm} of the 115 students who passed.`,
    correctPass: `The model left ${correctPass} of the 115 students who passed unflagged.`,
  };
  const accuracy = (100 * (caught + correctPass) / 130).toFixed(2);
  return notes[key] ?? `${caught} of 15 failures caught · ${flagged} of 130 flagged · ${accuracy}% accuracy`;
}

function start(bins) {
  let chosen = null, hover = null, result;
  let elapsed = 0, started = performance.now();
  const phase = () => (elapsed + (chart.classList.contains('paused') ? 0 : performance.now() - started)) / 1000 % 8;
  function focus() {
    const key = hover || chosen;
    for (const flow of chart.querySelectorAll('[data-flow]')) {
      flow.classList.toggle('muted', !!key && flow.dataset.flow !== key);
    }
    for (const button of counts) {
      button.setAttribute('aria-pressed', button.dataset.key === chosen);
    }
    byId('focus-note').textContent = explain(result, key);
  }
  function choose(key) {
    chosen = chosen === key ? null : key;
    hover = null;
    focus();
  }
  function draw() {
    const data = layout(result, chart.clientHeight);
    // Only numeric aggregate counts feed this SVG. Its geometry and motion
    // are shared with both of the self-contained GitHub README graphics.
    chart.innerHTML = '<style>' + motionCSS + '</style>' + rivers(data, chart.clientWidth, phase());
    chart.setAttribute('aria-label', explain(result) + '. ' + result.missed + ' missed. ' + result.falseAlarm + ' false alarms.');
    for (const { id, n, center } of data.nodes) {
      byId(id).style.top = center + 'px';
      byId(id).querySelector('strong').textContent = n;
    }
    hover = null;
    focus();
  }
  function update(cutoff) {
    const grade = (cutoff / 10).toFixed(1);
    slider.value = grade;
    byId('grade').textContent = grade;
    slider.setAttribute('aria-valuetext', grade + ' out of 20');
    result = evaluate(bins, cutoff);
    for (const button of counts) {
      button.querySelector('strong').textContent = result[button.dataset.key];
    }
    for (const button of presets) {
      button.setAttribute('aria-pressed', Number(button.dataset.value) === cutoff);
    }
    byId('progress').textContent = progress(result);
    draw();
  }
  function setCutoff(value) {
    update(value);
    const url = new URL(location.href);
    url.searchParams.set('cutoff', value / 10);
    history.replaceState(history.state, '', url);
  }
  function toggleMotion() {
    const paused = !chart.classList.contains('paused');
    if (paused) elapsed = phase() * 1000;
    else started = performance.now();
    chart.classList.toggle('paused', paused);
    motion.classList.toggle('still', paused);
    motion.textContent = paused ? 'Play lights' : 'Pause lights';
  }

  for (const button of counts) {
    const key = button.dataset.key;
    button.onclick = () => choose(key);
    button.onpointerenter = e => { if (e.pointerType === 'mouse') { hover = key; focus(); } };
    button.onpointerleave = () => { hover = null; focus(); };
  }
  chart.onpointermove = e => {
    if (e.pointerType !== 'mouse') return;
    const key = e.target.closest('[data-flow]')?.dataset.flow;
    if (hover !== key) { hover = key; focus(); }
  };
  chart.onpointerleave = () => { hover = null; focus(); };
  chart.onclick = e => choose(e.target.closest('[data-flow]')?.dataset.flow ?? null);
  byId('experiment').onkeydown = e => { if (e.key === 'Escape') choose(null); };
  byId('solve').onclick = () => {
    chosen = null;
    setCutoff(115);
    slider.focus();
    byId('experiment').scrollIntoView({ block: 'center' });
  };
  slider.oninput = () => update(Math.round(slider.valueAsNumber * 10));
  slider.onchange = () => setCutoff(Math.round(slider.valueAsNumber * 10));
  for (const button of presets) button.onclick = () => setCutoff(Number(button.dataset.value));
  motion.onclick = toggleMotion;
  reduce.onchange = () => { motion.hidden = reduce.matches; };
  motion.hidden = reduce.matches;
  byId('experiment').hidden = byId('challenge').hidden = byId('guide').hidden = false;
  update(readCutoff(location.search));
  new ResizeObserver(draw).observe(chart);
  byId('fallback').hidden = true;
}

try {
  start(await fetchJSON(new URL('bins.json', import.meta.url)));
} catch (error) {
  console.error('Showing the static cutoff comparison.', error);
  byId('experiment').hidden = byId('challenge').hidden = byId('guide').hidden = true;
  byId('fallback').hidden = false;
}
