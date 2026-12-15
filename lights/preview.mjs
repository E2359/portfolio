// Rebuild the two animated GitHub cards without external fonts, JS or APIs.
import { readFileSync, writeFileSync } from 'node:fs';
import { colors, evaluate, layout, motionCSS, rivers } from './flow.js';

const bins = JSON.parse(readFileSync(new URL('bins.json', import.meta.url)));
const text = (x, y, label, size, color, anchor = 'middle', extra = '') =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}" ${extra}>${label}</text>`;
const cream = colors.cream;
const muted = '#bfd0e9';
const numeral = 'font-family="Georgia,serif" font-weight="400"';
const bold = 'font-weight="bold"';

export function preview(cutoff) {
  const scores = evaluate(bins, cutoff * 10);
  const data = layout(scores, 248);
  const labels = ['Failed', 'Passed', 'Flagged', 'Not flagged'];
  const side = data.nodes.map(({ center, n, color }, i) => {
    const x = i < 2 ? 147 : 813;
    const anchor = i < 2 ? 'end' : 'start';
    return text(x, 74 + center, n, 47, colors[color], anchor, numeral) +
      text(x, 103 + center, labels[i], 22, muted, anchor, bold);
  }).join('\n');
  const { caught, missed, falseAlarm, correctPass } = scores;
  const title = `Flag predicted grades below ${cutoff}`;
  const description = `${caught} of 15 failures detected, ${missed} missed. ${falseAlarm} false alarms among 115 passes. ${correctPass} passes correctly identified.`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="384" viewBox="0 0 960 384" role="img">
<title>${title}</title><desc>${description}</desc>
<style>${motionCSS}</style>
<defs>
  <linearGradient id="night" x1="0" y1="0" x2="1" y2="1">
    <stop stop-color="#0c1631"/><stop offset=".64" stop-color="#192a50"/><stop offset="1" stop-color="#283459"/>
  </linearGradient>
</defs>
<rect width="960" height="384" rx="22" fill="url(#night)"/>
<g font-family="Arial,sans-serif">
  ${text(37, 46, 'ACTUAL', 18, muted, 'start', 'letter-spacing="2" ' + bold)}
  ${text(480, 47, title, 26, cream, 'middle', bold)}
  ${text(923, 46, 'MODEL', 18, muted, 'end', 'letter-spacing="2" ' + bold)}
  <g transform="translate(172 65)">${rivers(data, 616)}</g>
  ${side}
  <path d="M37 323H923" stroke="#425273"/>
  ${text(43, 363, caught + ' caught', 26, colors.coral, 'start', bold)}
  ${text(296, 363, missed + ' missed', 26, colors.coral, 'middle', bold)}
  ${text(558, 363, falseAlarm + ' false alarms', 26, colors.mint, 'middle', bold)}
  ${text(874, 363, 'Explore', 24, cream, 'end', bold)}
  <path d="M888 363l18 -18m-17 0h17v17" stroke="${cream}" stroke-width="3" fill="none" stroke-linejoin="round"/>
</g>
</svg>\n`;
}

for (const cutoff of [10, 12]) {
  writeFileSync(new URL('below-' + cutoff + '.svg', import.meta.url), preview(cutoff));
}
