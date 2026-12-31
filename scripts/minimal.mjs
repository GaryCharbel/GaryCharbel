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

/** hero({ name, role, headline: [line, line], accent: word, stats: [{ value, label }], frames, label }, theme) */
export function heroMin(d, t) {
  const H = 336;
  const s = 4;
  const fb = flipbook('m', d.frames, W - 44 - 30 * s, 40, s);
  let grid = '';
  for (let x = 0; x <= W; x += 56) grid += `<line x1="${x}" y1="0" x2="${x}" y2="${H}"/>`;
  for (let y = 0; y <= H; y += 56) grid += `<line x1="0" y1="${y}" x2="${W}" y2="${y}"/>`;
  const cols = [250, 190, 150, 140];
  let rollCss = '';
  let sx = 40;
  const stats = d.stats
    .map((st, i) => {
      const num = rollNumber(st.value, sx, 286, 30, t.fg, 0.75 + i * 0.12, `n${i}`);
      rollCss += num.css;
      const g = `${num.svg}<g class="r" ${delay(0.85 + i * 0.12)}><text x="${sx}" y="310" font-family="M" font-size="14" fill="${t.faint}">${xml(st.label)}</text></g>`;
      sx += cols[i] ?? 150;
      return g;
    })
    .join('');
  const [l1, l2] = d.headline;
  const words = d.name.split(' ');
  const name = words.map((w, i) => `<tspan class="r" ${delay(0.15 + i * 0.12)}>${xml(w)}</tspan>`).join(' ');
  const rest = l2.endsWith(d.accent) ? l2.slice(0, -d.accent.length) : l2;
  const ux = 40 + measure(rest, 'instrument400', 27);
  const uw = measure(d.accent.replace(/\.$/, ''), 'instrument400', 27);
  const mx = W - 44 - 30 * s;
  const glyph = { happy: 'heart', music: 'note', sleep: 'zz' }[d.mood] ?? 'heart';
  const every = d.mood === 'idle' ? 7 : 3.6;
  const floats = [0, 1, 2]
    .map((k) => `<g class="fl" style="animation-delay:${(2 + k * (every / 3)).toFixed(2)}s;animation-duration:${every}s">${icon(glyph, mx + 84 + k * 10, 46, 2, t.accent)}</g>`)
    .join('');
  const glints = [glint(true, 168, 90, 9, 1.6), glint(true, 56, 70, 11, 5), glint(false, 504, 70, 8, 3.2)].join('');
  const body = `<defs><clipPath id="c"><rect width="${W}" height="${H}" rx="18"/></clipPath>
<linearGradient id="gx"><stop offset="0" stop-color="${t.accent}" stop-opacity="0"/><stop offset="1" stop-color="${t.accent}" stop-opacity=".9"/></linearGradient>
<linearGradient id="gy" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.accent}" stop-opacity="0"/><stop offset="1" stop-color="${t.accent}" stop-opacity=".9"/></linearGradient>
<radialGradient id="glow" cx="${W - 110}" cy="60" r="300" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${t.accent}" stop-opacity=".16"/><stop offset="1" stop-color="${t.accent}" stop-opacity="0"/></radialGradient></defs>
${fb.defs}
<style>${FONTS}
${fb.style}${RISE}
.cue{transform-box:fill-box;transform-origin:left;animation:cue 2.6s ease-in-out infinite}
@keyframes cue{0%,100%{transform:scaleX(.3);opacity:.4}50%{transform:scaleX(1);opacity:1}}
.roll{animation-duration:1.4s;animation-timing-function:cubic-bezier(.16,1,.3,1);animation-fill-mode:backwards}
${rollCss}
.ul{stroke-dasharray:${uw.toFixed(0)};stroke-dashoffset:${uw.toFixed(0)};animation:ul .9s ${EASE} 1.05s forwards}
@keyframes ul{to{stroke-dashoffset:0}}
.gl{opacity:0}
@keyframes glx{0%{transform:translateX(0);opacity:0}8%{opacity:1}40%{transform:translateX(${W + 120}px);opacity:1}41%,100%{opacity:0;transform:translateX(${W + 120}px)}}
@keyframes gly{0%{transform:translateY(0);opacity:0}8%{opacity:1}40%{transform:translateY(${H + 120}px);opacity:1}41%,100%{opacity:0;transform:translateY(${H + 120}px)}}
.br{transform-origin:${W - 110}px 60px;animation:br 9s ease-in-out infinite}
@keyframes br{50%{opacity:.6;transform:scale(1.15)}}
.fl{opacity:0;animation-name:fl;animation-timing-function:ease-out;animation-iteration-count:infinite}
@keyframes fl{0%{opacity:0;transform:translateY(8px)}15%{opacity:.9}45%{opacity:0;transform:translateY(-26px)}100%{opacity:0;transform:translateY(-26px)}}
@media (prefers-reduced-motion:reduce){.cue,.roll,.gl,.br,.fl{animation:none}.ul{animation:none;stroke-dashoffset:0}}
</style>
<g clip-path="url(#c)">
<rect width="${W}" height="${H}" fill="${t.bg}"/>
<g stroke="${t.grid}" stroke-width="1">${grid}</g>
${glints}
<rect class="br" width="${W}" height="${H}" fill="url(#glow)"/>
<g class="r" ${delay(0.05)}><rect class="cue" x="40" y="47" width="34" height="2" fill="${t.accent}"/><text x="86" y="53" font-family="M" font-size="15" fill="${t.faint}">${xml(d.role)}</text></g>
<text x="37" y="124" font-family="B" font-weight="750" font-size="66" letter-spacing="-1.8" fill="${t.fg}">${name}</text>
<g class="r" ${delay(0.45)}><text x="40" y="170" font-family="I" font-size="27" fill="${t.dim}">${xml(l1)}</text></g>
<g class="r" ${delay(0.55)}><text x="40" y="204" font-family="I" font-size="27" fill="${t.dim}">${xml(rest)}<tspan fill="${t.accent}">${xml(d.accent)}</tspan></text></g>
<line class="ul" x1="${ux.toFixed(1)}" y1="212" x2="${(ux + uw).toFixed(1)}" y2="212" stroke="${t.accent}" stroke-width="2"/>
<rect x="40" y="242" width="${W - 80}" height="1.5" fill="${t.line}"/>
${stats}
<g class="r" ${delay(1.1)}>${fb.body}</g>
${floats}
</g>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="18" fill="none" stroke="${t.line}"/>`;
  return svg(W, H, d.label, body);
}

/** A quiet pill button: pixel icon, label, press count. The current mood's button is outlined in the accent. */
export function buttonMin(a, count, active, t) {
  const w = 260;
  const h = 60;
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
${shimmer}<g class="ic">${icon(a.icon, 26, 21, 3, t.accent)}</g>
<text x="64" y="38" font-family="${SYS}" font-size="20" font-weight="600" fill="${t.fg}">${xml(a.title)}</text>
<text x="${w - 28}" y="37" text-anchor="end" font-family="ui-monospace,SFMono-Regular,Consolas,monospace" font-size="15" fill="${t.faint}">${count}</text></g>`;
  return svg(w, h, `${a.title}: pressed ${count} times`, body);
}

/** The stack: one row per group, a small label and the logos in a single colour, like the portfolio. */
export function stackMin(groups, logos, t) {
  const size = 30;
  const gap = 20;
  const rowH = 52;
  const labelW = 190;
  const pad = 26;
  const H = pad * 2 + groups.length * rowH - (rowH - size);
  let body = '';
  groups.forEach(([label, items], gi) => {
    const y = pad + gi * rowH;
    body += `<g><text class="r" ${delay(0.1 + gi * 0.06)} x="${pad + 4}" y="${y + size / 2 + 5}" font-family="ui-monospace,SFMono-Regular,Consolas,monospace" font-size="14" fill="${t.faint}">${xml(label.toLowerCase())}</text>`;
    items.forEach(([name, it], i) => {
      const x = pad + labelW + i * (size + gap);
      const logo = it.slug && logos[it.slug];
      body += `<g class="r" ${delay(0.15 + gi * 0.06 + i * 0.04)}>`;
      body += logo
        ? `<path transform="translate(${x} ${y}) scale(${size / 24})" fill="${t.fg}" fill-opacity=".82" d="${logo.path}"><title>${xml(name)}</title></path>`
        : `<text x="${x + size / 2}" y="${y + size / 2 + 6}" text-anchor="middle" font-family="${SYS}" font-size="15" font-weight="700" fill="${t.fg}" fill-opacity=".82">${xml(it.label ?? name)}<title>${xml(name)}</title></text>`;
      body += '</g>';
    });
    body += '</g>';
  });
  const label = 'Stack. ' + groups.map(([g, list]) => `${g.toLowerCase()}: ${list.map(([n]) => n).join(', ')}`).join('; ') + '.';
  return svg(W, H, label, `<style>${RISE}</style><rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="18" fill="${t.card}" stroke="${t.line}"/>${body}`);
}
