// Pixel-art drawing for the profile cards: Silkscreen text, the mascot sprite, stepped frames and
// small icons, all as SVG paths. Each colour's pixels become one path, so the files stay small
// and crisp at any size. No dependencies (a tiny PNG reader decodes the sprite atlas).
import { readFileSync } from 'node:fs';
import zlib from 'node:zlib';

const data = (f) => new URL(`./data/${f}`, import.meta.url);
const FONT = JSON.parse(readFileSync(data('pixel-font.json'), 'utf8'));
export const SHEET = JSON.parse(readFileSync(data('buddy-sheet.json'), 'utf8'));

// The palette of the mascot's world (its own colours, from the Touch Bar app).
export const P = {
  bg: '#0d0920',
  panel: '#151030',
  slot: '#0b0820',
  pouch: '#120d2a',
  edge: '#3a2780',
  edgeSoft: '#2a1d5e',
  hi: '#5a3fb0',
  lav: '#b7a3ff',
  dim: '#7a69c2',
  white: '#f4f0ff',
  gold: '#e8b23e',
  red: '#ff2e3a',
  green: '#2fd37f',
  pink: '#ff8a93',
};

export const xml = (t) =>
  String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Neon colours for the retro-futuristic look (synthwave sun, grid and holo HUD).
export const N = {
  sky: '#05021a',
  glass: '#0a0525',
  cyan: '#3ff3ff',
  cyanDim: '#8fe9ff',
  mag: '#ff3fd2',
  gold: '#ffcf4a',
  lav: '#b7a3ff',
  dim: '#9b8fd6',
  white: '#ffffff',
};

// Every card gets the same glow filter: use filter="url(#glow)" on anything that should shine.
export const doc = (w, h, label, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" role="img" aria-label="${xml(label)}">
<title>${xml(label)}</title>
<defs><filter id="glow" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
${body}
</svg>
`;

// The stepped (pixel-corner) outline of a box, as a path.
export function stepped(x, y, w, h, p) {
  return `M${x + 2 * p} ${y}H${x + w - 2 * p}V${y + p}H${x + w - p}V${y + 2 * p}H${x + w}V${y + h - 2 * p}H${x + w - p}V${y + h - p}H${x + w - 2 * p}V${y + h}H${x + 2 * p}V${y + h - p}H${x + p}V${y + h - 2 * p}H${x}V${y + 2 * p}H${x + p}V${y + p}H${x + 2 * p}Z`;
}

// A neon box: dark glass inside, a glowing stepped outline.
export function neon(x, y, w, h, p, { stroke = N.cyan, fill = N.glass, fillOpacity = 1, width = 2, glow = true, opacity = 1 } = {}) {
  const d = stepped(x + width / 2, y + width / 2, w - width, h - width, p);
  return `<path d="${d}" fill="${fill}" fill-opacity="${fillOpacity}"/><path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-opacity="${opacity}"${glow ? ' filter="url(#glow)"' : ''}/>`;
}

// Collects pixel runs per colour and writes one <path> each.
class Canvas {
  constructor() {
    this.runs = new Map();
  }
  run(color, x, y, w, h) {
    if (!this.runs.has(color)) this.runs.set(color, []);
    this.runs.get(color).push(`M${+x.toFixed(2)} ${+y.toFixed(2)}h${+w.toFixed(2)}v${+h.toFixed(2)}h${-w.toFixed(2)}z`);
  }
  bits(rows, x0, y0, s, color) {
    rows.forEach((row, r) => {
      let c = 0;
      while (c < row.length) {
        if (row[c] !== '1') {
          c++;
          continue;
        }
        let n = 1;
        while (row[c + n] === '1') n++;
        this.run(color, x0 + c * s, y0 + r * s, n * s, s);
        c += n;
      }
    });
    return this;
  }
  svg(attrs = '') {
    return [...this.runs].map(([color, d]) => `<path${attrs} fill="${color}" d="${d.join('')}"/>`).join('');
  }
}

// ------------------------------------------------------------------------------------- text
export function textWidth(str, s, style = 'bold') {
  return [...str].reduce((w, ch) => w + (FONT[style][ch] ?? FONT[style]['?'])[0].length * s, 0);
}

export function text(str, x, y, s, color, { style = 'bold', anchor = 'start' } = {}) {
  const g = FONT[style];
  let cx = anchor === 'middle' ? x - textWidth(str, s, style) / 2 : anchor === 'end' ? x - textWidth(str, s, style) : x;
  const cv = new Canvas();
  for (const ch of str) {
    const rows = g[ch] ?? g['?'];
    cv.bits(rows, cx, y, s, color);
    cx += rows[0].length * s;
  }
  return cv.svg();
}

// ------------------------------------------------------------------------------------ frames
// A panel with stepped (pixel) corners: border colour, fill, and an optional highlight row on top.
export function frame(x, y, w, h, p, fill, edge, hi) {
  return `<path fill="${edge}" d="M${x + 2 * p} ${y}h${w - 4 * p}v${p}h${p}v${p}h${p}v${h - 4 * p}h${-p}v${p}h${-p}v${p}h${-(w - 4 * p)}v${-p}h${-p}v${-p}h${-p}v${-(h - 4 * p)}h${p}v${-p}h${p}z"/>
<path fill="${fill}" d="M${x + p} ${y + 2 * p}h${w - 2 * p}v${h - 4 * p}h${-(w - 2 * p)}z M${x + 2 * p} ${y + p}h${w - 4 * p}v${h - 2 * p}h${-(w - 4 * p)}z"/>${
    hi ? `\n<path fill="${hi}" d="M${x + 2 * p} ${y + p}h${w - 4 * p}v${p}h${-(w - 4 * p)}z"/>` : ''
  }`;
}

// ------------------------------------------------------------------------------------- icons
export const ICON = {
  heart: ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'],
  note: ['0001110', '0001011', '0001001', '0001000', '0111000', '1111000', '0110000'],
  zz: ['1111100', '0001000', '0010000', '0100000', '1111100'],
};
export const icon = (name, x, y, s, color) => new Canvas().bits(ICON[name], x, y, s, color).svg();

// -------------------------------------------------------------------------------- the sprite
function readPng(url) {
  const buf = readFileSync(url);
  let pos = 8;
  let w = 0;
  let h = 0;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const chunk = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      w = chunk.readUInt32BE(0);
      h = chunk.readUInt32BE(4);
      if (chunk[8] !== 8 || chunk[9] !== 6 || chunk[12] !== 0) throw new Error('buddy atlas must be 8-bit RGBA, not interlaced');
    }
    if (type === 'IDAT') idat.push(chunk);
    pos += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * 4;
  const px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const a = x >= 4 ? px[y * stride + x - 4] : 0;
      const b = y ? px[(y - 1) * stride + x] : 0;
      const c = x >= 4 && y ? px[(y - 1) * stride + x - 4] : 0;
      let v = raw[y * (stride + 1) + 1 + x];
      if (filter === 1) v += a;
      else if (filter === 2) v += b;
      else if (filter === 3) v += (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      px[y * stride + x] = v & 255;
    }
  }
  return (x, y) => {
    const i = y * stride + x * 4;
    if (px[i + 3] < 128) return null;
    return '#' + [px[i], px[i + 1], px[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
  };
}
// The sheet names the file as it is in the Touch Bar app (buddy-atlas-v3.png); here it is buddy-atlas.png.
const atlas = readPng(data('buddy-atlas.png'));

// One frame of the atlas as paths, scaled by s.
export function sprite(rect, x0, y0, s) {
  const cv = new Canvas();
  for (let y = 0; y < rect.h; y++) {
    let x = 0;
    while (x < rect.w) {
      const col = atlas(rect.x + x, rect.y + y);
      if (!col) {
        x++;
        continue;
      }
      let n = 1;
      while (x + n < rect.w && atlas(rect.x + x + n, rect.y + y) === col) n++;
      cv.run(col, x0 + x * s, y0 + y * s, n * s, s);
      x += n;
    }
  }
  return cv.svg();
}

export const mood = (name) => SHEET.moods.find((m) => m.name === name);

// Frames shown one after another, forever: each distinct frame is drawn once in <defs>, and every
// step of the loop is a <use> with its own CSS keyframes switching it on for its slice of time
// (works inside <img>, no script). With reduced motion only the first step shows, standing still.
export function flipbook(id, frames, x, y, s) {
  const total = frames.reduce((t, f) => t + f.ms, 0);
  const unique = [];
  const keyOf = (r) => `${r.x},${r.y}`;
  for (const f of frames) if (!unique.some((u) => keyOf(u) === keyOf(f.rect))) unique.push(f.rect);
  const defs = unique.map((r, i) => `<g id="${id}${i}">${sprite(r, x, y, s)}</g>`).join('\n');
  const pct = (v) => +(v * 100).toFixed(3);
  let t = 0;
  let css = '';
  const uses = frames
    .map((f, i) => {
      const start = pct(t / total);
      const end = pct((t + f.ms) / total);
      t += f.ms;
      const ref = `#${id}${unique.findIndex((u) => keyOf(u) === keyOf(f.rect))}`;
      css += `.${id}s${i}{visibility:hidden;animation:${id}k${i} ${(total / 1000).toFixed(2)}s step-end infinite}
@keyframes ${id}k${i}{0%{visibility:hidden}${start}%{visibility:visible}${end}%{visibility:hidden}}\n`;
      return `<use href="${ref}" class="${id}s${i}"/>`;
    })
    .join('\n');
  css += `@media (prefers-reduced-motion:reduce){[class^="${id}s"]{animation:none}.${id}s0{visibility:visible}}\n`;
  return { defs: `<defs>${defs}</defs>`, style: `<style>${css}</style>`, body: uses };
}
