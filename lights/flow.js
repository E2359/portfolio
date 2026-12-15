// Cutoffs and predictions are integers in tenths of a grade. Ties are not flagged.
export function readCutoff(search) {
  const value = Number(new URLSearchParams(search).get('cutoff')) * 10;
  return Number.isInteger(value) && value >= 50 && value <= 150 ? value : 100;
}

export function evaluate(bins, cutoff) {
  const result = { caught: 0, missed: 0, falseAlarm: 0, correctPass: 0 };
  for (const [score, passed, failed] of bins) {
    if (score < cutoff) {
      result.caught += failed;
      result.falseAlarm += passed;
    } else {
      result.missed += failed;
      result.correctPass += passed;
    }
  }
  return result;
}

// A two-column Sankey. Both ends have the same pixels per observation.
// The two gaps also leave room for a zero-count label at either extreme.
export function layout({ caught, missed, falseAlarm, correctPass }, height) {
  const failed = caught + missed, passed = falseAlarm + correctPass;
  const flagged = caught + falseAlarm, clear = passed + failed - flagged;
  const gap = Math.min(68, height * .3), pad = 14;
  const unit = (height - gap - 2 * pad) / (failed + passed);
  const low = (n) => height - pad - n * unit;
  const high = (n) => pad + n * unit;
  const bands = [
    ['correctPass', correctPass, low(correctPass), low(correctPass), 'mint'],
    ['falseAlarm', falseAlarm, low(passed), high(caught), 'mint'],
    ['missed', missed, high(caught), low(clear), 'coral'],
    ['caught', caught, high(0), high(0), 'coral'],
  ].map(([id, n, from, to, color]) => ({ id, n, from, to, color, size: n * unit }));
  const nodes = [
    ['failed', failed, pad, 'coral'], ['passed', passed, low(passed), 'mint'],
    ['flagged', flagged, pad, 'cream'], ['clear', clear, low(clear), 'cream'],
  ].map(([id, n, y, color]) => ({
    id, n, y, color, size: n * unit,
    center: Math.max(26, Math.min(height - 26, y + n * unit / 2)),
  }));
  return { bands, nodes, unit };
}

export const colors = { mint: '#76eddb', coral: '#ff997e', cream: '#fff1cd' };
const round = n => Number(n.toFixed(2));

// SVG path animation has a static fallback in email clients, image previews
// and browsers with reduced motion. One light represents one observation.
export const motionCSS = `
  @keyframes drift { from { offset-distance:0% } to { offset-distance:100% } }
  @supports (offset-path:path("M0 0L1 1")) {
    @media (prefers-reduced-motion:no-preference) {
      .current .light { transform:none; offset-path:var(--path); offset-rotate:0deg;
        animation:drift 8s linear var(--delay) infinite; }
      .paused .light { animation-play-state:paused; }
    }
  }`;

function river(band, width, unit, phase) {
  const { id, n, from, to, color, size } = band;
  if (!n) return '';
  const dy = round(to - from), a = round(width / 3), b = round(2 * width / 3);
  const path = `M0 0C${a} 0 ${b} ${dy} ${width} ${dy}`;
  const shape = `${path}v${round(size)}c-${a} 0 -${b} ${-dy} ${-width} ${-dy}Z`;
  const r = round(Math.min(3.2, 1.18 + width / 300));
  const lights = Array.from({ length: n }, (_, i) => {
    // Evenly place lights across the band. Stagger their progress so the
    // display doesn't turn into rows of points marching in lockstep.
    const t = (.19 + i * .61803398875 + .037 * Math.sin(4 * i + n) + from * .021) % 1;
    const y = round((i + .5) * unit);
    const x = round(t * width), bend = round(dy * t * t * (3 - 2 * t));
    return `<g transform="translate(0 ${y})"><circle class="light" r="${r}" transform="translate(${x} ${bend})" style="--delay:-${round(8 * t + phase)}s"/></g>`;
  }).join('');
  return `<g data-flow="${id}" transform="translate(0 ${round(from)})" fill="${colors[color]}" style="--path:path('${path}')">
    <path d="${shape}" fill-opacity="${color === 'coral' ? .39 : .22}" stroke="${colors[color]}" stroke-width=".8" stroke-opacity=".6"/>
    <g pointer-events="none" stroke="${colors[color]}" stroke-opacity=".13" stroke-width="${round(1.45*r)}">${lights}</g>
  </g>`;
}

export function rivers({ bands, nodes, unit }, width, phase = 0) {
  const flows = bands.map(band => river(band, width, unit, phase)).join('\n');
  const ends = nodes.map(({ y, n, size, color }, i) => n ?
    `<rect x="${i < 2 ? -3 : width - 3}" y="${round(y)}" width="6" height="${round(size)}" rx="2" fill="${colors[color]}"/>` : '');
  return `<g class="current">${flows}\n${ends.join('')}</g>`;
}
