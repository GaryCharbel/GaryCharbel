// Minimal cards in the portfolio's style: its fonts, colours and gentle "rise" animation, each
// drawn twice (light and dark) so the README can pick the visitor's theme with <picture>.
import { readFileSync } from 'node:fs';
import { flipbook, icon, xml } from './pixel.mjs';

export const THEMES = {
  light: { bg: '#f2efe8', card: '#f7f5f0', fg: '#14161b', dim: 'rgba(20,22,27,.72)', faint: 'rgba(20,22,27,.55)', line: 'rgba(20,22,27,.12)', grid: 'rgba(20,22,27,.07)', accent: '#c83f17' },
  dark: { bg: '#0b0e13', card: '#10141b', fg: '#e8eaee', dim: 'rgba(232,234,238,.75)', faint: 'rgba(232,234,238,.55)', line: 'rgba(232,234,238,.14)', grid: 'rgba(232,234,238,.06)', accent: '#ff7a4d' },
};

// Bricolage Grotesque, Instrument Sans and JetBrains Mono (all SIL OFL 1.1), subset to basic Latin.
const font = (f) => readFileSync(new URL(`./data/fonts/${f}.woff2`, import.meta.url)).toString('base64');
const FONTS = `@font-face{font-family:B;src:url(data:font/woff2;base64,${font('bricolage')}) format('woff2');font-weight:200 800}
@font-face{font-family:I;src:url(data:font/woff2;base64,${font('instrument')}) format('woff2');font-weight:400 700}
@font-face{font-family:M;src:url(data:font/woff2;base64,${font('jetbrains')}) format('woff2')}`;
const SYS = `-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif`;
const EASE = 'cubic-bezier(.2,.7,.2,1)';
const RISE = `.r{opacity:0;animation:rise .8s ${EASE} forwards}
@keyframes rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.r{animation:none;opacity:1}}`;
const delay = (s) => `style="animation-delay:${s.toFixed(2)}s"`;

const svg = (w, h, label, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${xml(label)}"><title>${xml(label)}</title>\n${body}\n</svg>\n`;

export const W = 840;

const METRICS = JSON.parse(readFileSync(new URL('./data/fonts/metrics.json', import.meta.url), 'utf8'));
const measure = (str, font, size) => [...str].reduce((w, c) => w + (METRICS[font][c] ?? 0.6), 0) * size;

// A number that rolls up like a counter: each digit is a column of the digits up to it, which
// slides into place. With reduced motion the columns simply sit at their final digit.
function rollNumber(value, x, y, size, fill, start, id) {
  const lh = size * 1.6;
  let cx = x;
  let cols = '';
  const keys = new Set();
  [...value].forEach((ch, i) => {
    const w = (METRICS.bricolage700[ch] ?? 0.6) * size;
    if (/\d/.test(ch)) {
      const d = +ch;
      const seq = [...Array(10 + d + 1).keys()].map((n) => n % 10); // one full turn, then up to the digit
      const n = seq.length - 1;
      keys.add(n);
      const digits = seq.map((v, k) => `<text x="${(cx + w / 2).toFixed(1)}" y="${(y + (n - k) * lh).toFixed(1)}" text-anchor="middle">${v}</text>`).join('');
      cols += `<g class="roll" style="animation-name:roll${n};animation-delay:${(start + i * 0.07).toFixed(2)}s">${digits}</g>`;
    } else cols += `<text x="${cx.toFixed(1)}" y="${y}" class="r" ${delay(start + 0.5)}>${xml(ch)}</text>`;
    cx += w;
  });
  const clip = `<clipPath id="${id}"><rect x="${x - 4}" y="${(y - size * 0.85).toFixed(1)}" width="${cx - x + 8}" height="${(size * 1.1).toFixed(1)}"/></clipPath>`;
  const css = [...keys].map((n) => `@keyframes roll${n}{from{opacity:0;transform:translateY(${(-n * lh).toFixed(1)}px)}12%{opacity:1}}`).join('');
  return { svg: `${clip}<g clip-path="url(#${id})" font-family="B" font-weight="700" font-size="${size}" fill="${fill}">${cols}</g>`, css };
}

// A short accent glint that travels along one grid line now and then.
function glint(horizontal, pos, len, dur, wait) {
  const d = horizontal ? `M${-len} ${pos}h${len}` : `M${pos} ${-len}v${len}`;
  const g = horizontal ? 'gx' : 'gy';
  return `<path class="gl" d="${d}" stroke="url(#${g})" stroke-width="1.5" style="animation:${horizontal ? 'glx' : 'gly'} ${dur}s linear ${wait}s infinite"/>`;
}

const MOTION = `.roll{animation-duration:1.4s;animation-timing-function:cubic-bezier(.16,1,.3,1);animation-fill-mode:backwards}
.gl{opacity:0}
@keyframes glx{0%{transform:translateX(0);opacity:0}8%{opacity:1}40%{transform:translateX(${W + 120}px);opacity:1}41%,100%{opacity:0;transform:translateX(${W + 120}px)}}
@keyframes gly{0%{transform:translateY(0);opacity:0}8%{opacity:1}40%{transform:translateY(420px);opacity:1}41%,100%{opacity:0;transform:translateY(420px)}}
.fl{opacity:0;animation-name:fl;animation-timing-function:ease-out;animation-iteration-count:infinite}
@keyframes fl{0%{opacity:0;transform:translateY(8px)}15%{opacity:.9}45%{opacity:0;transform:translateY(-30px)}100%{opacity:0;transform:translateY(-30px)}}
.bob{animation:bob 3.2s ease-in-out infinite}@keyframes bob{50%{transform:translateY(-5px)}}
.sh2{transform-box:fill-box;transform-origin:center;animation:sh2 3.2s ease-in-out infinite}@keyframes sh2{50%{transform:scaleX(.86);opacity:.6}}
.br{animation:br 9s ease-in-out infinite}@keyframes br{50%{opacity:.55}}
@media (prefers-reduced-motion:reduce){.roll,.gl,.fl,.bob,.sh2,.br,.cue{animation:none}.ul{animation:none;stroke-dashoffset:0}}`;

/**
 * The hero: name and a rotating "I build ..." line on the left, the mascot large on the right with
 * a speech bubble saying its mood, and the counts underneath.
 * d = { name, role, build: [phrases], stats: [{ value, label }], frames, mood, word, label }
 */
export function heroMin(d, t) {
  const H = 324;
  const s = 7;
  const mw = 30 * s;
  const mx = W - 50 - mw;
  const my = 130;
  const mcx = mx + mw / 2;
  const fb = flipbook('m', d.frames, mx, my, s);
  let grid = '';
  for (let x = 0; x <= W; x += 56) grid += `<line x1="${x}" y1="0" x2="${x}" y2="${H}"/>`;
  for (let y = 0; y <= H; y += 56) grid += `<line x1="0" y1="${y}" x2="${W}" y2="${y}"/>`;
  // counts
  const cols = [160, 150, 115, 100];
  let sx = 40;
  let rollCss = '';
  const stats = d.stats
    .map((st, i) => {
      const num = rollNumber(st.value, sx, 272, 28, t.fg, 0.8 + i * 0.12, `n${i}`);
      rollCss += num.css;
      const g = `${num.svg}<text class="r" ${delay(0.9 + i * 0.12)} x="${sx}" y="296" font-family="M" font-size="13" fill="${t.faint}">${xml(st.label)}</text>`;
      sx += cols[i] ?? 120;
      return g;
    })
    .join('');
  // the portfolio's headline, its last word in the accent and underlined as it lands
  const [l1, l2] = d.headline;
  const rest = l2.endsWith(d.accent) ? l2.slice(0, -d.accent.length) : l2;
  const ux = 40 + measure(rest, 'instrument400', 27);
  const uw = measure(d.accent.replace(/\.$/, ''), 'instrument400', 27);
  const words = `<text class="r" ${delay(0.45)} x="40" y="166" font-family="I" font-size="27" fill="${t.dim}">${xml(l1)}</text>
<text class="r" ${delay(0.55)} x="40" y="200" font-family="I" font-size="27" fill="${t.dim}">${xml(rest)}<tspan fill="${t.accent}">${xml(d.accent)}</tspan></text>
<line class="ul" x1="${ux.toFixed(1)}" y1="208" x2="${(ux + uw).toFixed(1)}" y2="208" stroke="${t.accent}" stroke-width="2"/>`;
  const ulCss = `.ul{stroke-dasharray:${uw.toFixed(0)};stroke-dashoffset:${uw.toFixed(0)};animation:ul .9s ${EASE} 1.05s forwards}@keyframes ul{to{stroke-dashoffset:0}}`;
  // the mascot's speech bubble and its floating hearts / notes / z's
  const bubbleText = d.word.toLowerCase();
  const bw = Math.round(measure(bubbleText, 'bricolage700', 15) + 44);
  const bxl = mcx - bw / 2 + 30;
  const bubble = `<g class="r" ${delay(1.4)}><rect x="${bxl}" y="54" width="${bw}" height="34" rx="17" fill="${t.card}" stroke="${t.line}"/>
<path d="M${bxl + 26} 87.5l-6 12 15-12" fill="${t.card}" stroke="${t.line}" stroke-linejoin="round"/><rect x="${bxl + 18}" y="84" width="20" height="4" fill="${t.card}"/>
<circle cx="${bxl + 20}" cy="71" r="4" fill="${t.accent}"/><text x="${bxl + 32}" y="76" font-family="B" font-weight="700" font-size="15" fill="${t.fg}">${xml(bubbleText)}</text></g>`;
  const glyph = { happy: 'heart', music: 'note', sleep: 'zz' }[d.mood] ?? 'heart';
  const every = d.mood === 'idle' ? 7 : 3.6;
  const floats = [0, 1, 2]
    .map((k) => `<g class="fl" style="animation-delay:${(2.2 + k * (every / 3)).toFixed(2)}s;animation-duration:${every}s">${icon(glyph, mx + mw - 40 + k * 12, my - 6, 2, t.accent)}</g>`)
    .join('');
  const glints = [glint(true, 112, 90, 9, 1.6), glint(true, 224, 70, 11, 5), glint(false, 392, 70, 8, 3.2)].join('');
  const body = `<defs><clipPath id="c"><rect width="${W}" height="${H}" rx="18"/></clipPath>
<linearGradient id="gx"><stop offset="0" stop-color="${t.accent}" stop-opacity="0"/><stop offset="1" stop-color="${t.accent}" stop-opacity=".9"/></linearGradient>
<linearGradient id="gy" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.accent}" stop-opacity="0"/><stop offset="1" stop-color="${t.accent}" stop-opacity=".9"/></linearGradient>
<radialGradient id="glow" cx="${mcx}" cy="${my + 40}" r="230" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${t.accent}" stop-opacity=".22"/><stop offset="1" stop-color="${t.accent}" stop-opacity="0"/></radialGradient></defs>
${fb.defs}
<style>${FONTS}
${fb.style}${RISE}
${MOTION}
${rollCss}
${ulCss}
.cue{transform-box:fill-box;transform-origin:left;animation:cue 2.6s ease-in-out infinite}
@keyframes cue{0%,100%{transform:scaleX(.3);opacity:.4}50%{transform:scaleX(1);opacity:1}}
</style>
<g clip-path="url(#c)">
<rect width="${W}" height="${H}" fill="${t.bg}"/>
<g stroke="${t.grid}" stroke-width="1">${grid}</g>
${glints}
<rect class="br" width="${W}" height="${H}" fill="url(#glow)"/>
<g class="r" ${delay(0.05)}><rect class="cue" x="40" y="45" width="34" height="2" fill="${t.accent}"/><text x="86" y="51" font-family="M" font-size="14" fill="${t.faint}">${xml(d.role)}</text></g>
<text x="37" y="122" font-family="B" font-weight="750" font-size="64" letter-spacing="-1.8" fill="${t.fg}">${d.name
    .split(' ')
    .map((w, i) => `<tspan class="r" ${delay(0.15 + i * 0.12)}>${xml(w)}</tspan>`)
    .join(' ')}</text>
${words}
<rect x="40" y="230" width="${mx - 90}" height="1.5" fill="${t.line}"/>
${stats}
<ellipse class="sh2" cx="${mcx}" cy="${my + 15 * s + 10}" rx="${mw * 0.38}" ry="7" fill="${t.fg}" opacity=".12"/>
<g class="r" ${delay(1.1)}><g class="bob">${fb.body}</g></g>
${floats}
${bubble}
</g>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="18" fill="none" stroke="${t.line}"/>`;
  return svg(W, H, d.label, body);
}

/** A quiet pill button: pixel icon, label, press count. The current mood's button is outlined in the accent. */
export function buttonMin(a, count, active, t) {
  const w = 220;
  const h = 54;
  const shimmer = active
    ? `<defs><linearGradient id="sh"><stop offset="0" stop-color="${t.accent}" stop-opacity="0"/><stop offset=".5" stop-color="${t.accent}" stop-opacity=".22"/><stop offset="1" stop-color="${t.accent}" stop-opacity="0"/></linearGradient><clipPath id="pc"><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="${(h - 2) / 2}"/></clipPath></defs><g clip-path="url(#pc)"><rect class="sh" x="-90" y="0" width="90" height="${h}" fill="url(#sh)"/></g>`
    : '';
  const css = `${RISE}
.ic{transform-box:fill-box;transform-origin:center;animation:beat ${active ? 1.6 : 4.8}s ease-in-out 1s infinite}
@keyframes beat{0%,30%,100%{transform:scale(1)}10%{transform:scale(1.18)}20%{transform:scale(.96)}}
.sh{animation:sh 4.5s ease-in-out 1.2s infinite}@keyframes sh{0%{transform:translateX(0)}40%,100%{transform:translateX(${w + 90}px)}}
@media (prefers-reduced-motion:reduce){.ic,.sh{animation:none}}`;
  const body = `<style>${css}</style><g class="r" ${delay(0.2)}>
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="${(h - 2) / 2}" fill="${active ? t.accent : t.card}" fill-opacity="${active ? 0.1 : 1}" stroke="${active ? t.accent : t.line}" stroke-width="1.5"/>
${shimmer}<g class="ic">${icon(a.icon, 24, 18, 3, t.accent)}</g>
<text x="60" y="34" font-family="${SYS}" font-size="18" font-weight="600" fill="${t.fg}">${xml(a.title)}</text>
<text x="${w - 26}" y="34" text-anchor="end" font-family="ui-monospace,SFMono-Regular,Consolas,monospace" font-size="14" fill="${t.faint}">${count}</text></g>`;
  return svg(w, h, `${a.title}: pressed ${count} times`, body);
}

// Tiles carry only the two fonts they use.
const TILE_FONTS = `@font-face{font-family:B;src:url(data:font/woff2;base64,${font('bricolage')}) format('woff2');font-weight:200 800}
@font-face{font-family:M;src:url(data:font/woff2;base64,${font('jetbrains')}) format('woff2')}`;

/**
 * A project tile: its looping recording (embedded, so it keeps playing inside the card), the name
 * with a colour dot, the latest release, one line and the tags.
 * p = { title, color, release, line, tags, media (base64 webp), mediaW, mediaH, index }
 */
export function tileMin(p, t) {
  const w = 420;
  const h = 352;
  const iw = 400;
  const ih = 250;
  const body = `<defs><clipPath id="m"><rect x="10" y="10" width="${iw}" height="${ih}" rx="10"/></clipPath></defs>
<style>${TILE_FONTS}
${RISE}
.dot{animation:dot 2.4s ease-in-out infinite}@keyframes dot{50%{opacity:.35}}
@media (prefers-reduced-motion:reduce){.dot{animation:none}}</style>
<g class="r" ${delay(0.1 + p.index * 0.12)}>
<rect x=".75" y=".75" width="${w - 1.5}" height="${h - 1.5}" rx="16" fill="${t.card}" stroke="${t.line}" stroke-width="1.5"/>
<rect x="10" y="10" width="${iw}" height="${ih}" rx="10" fill="#0b0e13"/>
<image clip-path="url(#m)" href="data:image/webp;base64,${p.media}" x="10" y="10" width="${iw}" height="${ih}" preserveAspectRatio="xMidYMid slice"/>
<circle class="dot" cx="26" cy="290" r="5" fill="${p.color}"/>
<text x="40" y="297" font-family="B" font-weight="700" font-size="21" fill="${t.fg}">${xml(p.title)}</text>
${p.release ? `<text x="${w - 18}" y="296" text-anchor="end" font-family="M" font-size="13" fill="${t.faint}">${xml(p.release)}</text>` : ''}
<text x="20" y="321" font-family="B" font-weight="400" font-size="15" fill="${t.dim}">${xml(p.line)}</text>
<text x="20" y="340" font-family="M" font-size="11.5" fill="${t.faint}">${xml(p.tags.join(' · '))}</text>
</g>`;
  return svg(w, h, `${p.title}${p.release ? ` ${p.release}` : ''}: ${p.line}. ${p.tags.join(', ')}.`, body);
}

/** The stack: two centred rows of logos in one calm colour, rising in one by one. */
export function stackMin(groups, logos, t) {
  const items = groups.flatMap(([, list]) => list);
  const size = 26;
  const gap = 22;
  const half = Math.ceil(items.length / 2);
  const rows = [items.slice(0, half), items.slice(half)];
  const H = 24 + rows.length * (size + 18);
  let body = '';
  rows.forEach((row, ri) => {
    let x = (W - (row.length * size + (row.length - 1) * gap)) / 2;
    const y = 16 + ri * (size + 18);
    row.forEach(([name, it], i) => {
      const logo = it.slug && logos[it.slug];
      body += `<g class="r" ${delay(0.1 + (ri * half + i) * 0.03)}>`;
      body += logo
        ? `<path transform="translate(${x.toFixed(1)} ${y}) scale(${size / 24})" fill="${t.fg}" fill-opacity=".72" d="${logo.path}"><title>${xml(name)}</title></path>`
        : `<text x="${(x + size / 2).toFixed(1)}" y="${y + size / 2 + 5}" text-anchor="middle" font-family="${SYS}" font-size="14" font-weight="700" fill="${t.fg}" fill-opacity=".72">${xml(it.label ?? name)}<title>${xml(name)}</title></text>`;
      body += '</g>';
      x += size + gap;
    });
  });
  const label = 'Stack. ' + groups.map(([g, list]) => `${g.toLowerCase()}: ${list.map(([n]) => n).join(', ')}`).join('; ') + '.';
  return svg(W, H, label, `<style>${RISE}</style>${body}`);
}
