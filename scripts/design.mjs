// The profile page, drawn from the README design as one continuous column: every card is 800 px
// wide, starts at the same left edge and has no background, so together they read as one page on
// GitHub's own background. Text is drawn from glyph outlines (see build_glyphs.py) so it renders
// the same everywhere. Each card has a dark and a light version; the README picks one with <picture>.
import { readFileSync } from 'node:fs';

const GLYPHS = JSON.parse(readFileSync(new URL('./data/fonts/glyphs.json', import.meta.url), 'utf8'));

export const THEMES = {
  dark: { fg: '#E8EAEE', dim: '#A8ABB2', faint: '#8A8D94', fainter: '#6F737B', line: 'rgba(232,234,238,0.16)', accent: '#FF7A4D' },
  light: { fg: '#0B0E13', dim: '#5B6069', faint: '#6B7079', fainter: '#858A93', line: 'rgba(11,14,19,0.14)', accent: '#C9410F' },
};
export const W = 800;
// Phone versions of every card are 400 px wide, so the same type sizes come out about twice as big
// on a phone screen. A theme carries its width: { ...THEMES.dark, w: PHONE }.
export const PHONE = 400;
const widthOf = (t) => t.w ?? W;
export const SPLIT = 0.85; // a project row: text cell and Download cell

const xml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const EASE = 'cubic-bezier(.2,.7,.2,1)';
// Everything is visible by default; the animation only supplies the hidden start (fill: backwards),
// so a viewer that never runs animations still shows all the text.
const RISE = `.r{animation:rise .7s ${EASE} backwards}@keyframes rise{from{opacity:0;transform:translateY(8px)}}`;
const STILL = (cls) => `@media (prefers-reduced-motion:reduce){${cls}{animation:none}}`;
const delay = (s) => `style="animation-delay:${s.toFixed(2)}s"`;

/** Width of `str` in px. ls = letter spacing in em. */
export function measure(str, face, size, ls = 0) {
  const f = GLYPHS[face];
  const chars = [...str];
  return chars.reduce((w, c) => w + ((f.glyphs[c]?.w ?? f.upm * 0.5) / f.upm) * size, 0) + Math.max(0, chars.length - 1) * ls * size;
}

/** One card: collects the glyphs its text uses, so each outline is written once. */
class Card {
  constructor() {
    this.used = new Map();
  }

  /** Text at (x, baseline y). anchor: start | middle | end. */
  text(str, x, y, face, size, fill, { ls = 0, anchor = 'start', attrs = '' } = {}) {
    const f = GLYPHS[face];
    const s = size / f.upm;
    const width = measure(str, face, size, ls);
    let cx = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
    let uses = '';
    for (const c of str) {
      const g = f.glyphs[c];
      if (g?.d) {
        const id = `${face}-${c.codePointAt(0).toString(36)}`;
        this.used.set(id, g.d);
        uses += `<use href="#${id}" x="${(cx / s).toFixed(0)}"/>`;
      }
      cx += ((g?.w ?? f.upm * 0.5) / f.upm) * size + ls * size;
    }
    // attrs (e.g. an animation class) go on a wrapper: a CSS transform on the scaled group itself
    // would replace its scale and blow the glyphs up.
    const g = `<g fill="${fill}" transform="translate(0 ${y}) scale(${s.toFixed(5)})">${uses}</g>`;
    return attrs ? `<g ${attrs}>${g}</g>` : g;
  }

  svg(w, h, label, body, css = '') {
    const defs = [...this.used].map(([id, d]) => `<path id="${id}" d="${d}"/>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${xml(label)}"><title>${xml(label)}</title>
<defs>${defs}</defs>${css ? `<style>${css}</style>` : ''}
${body}
</svg>
`;
  }
}

const rule = (w, t, y = 0) => `<rect x="0" y="${y}" width="${w}" height="1" fill="${t.line}"/>`;

/**
 * The header: role and handle, the name with an accent rule that draws in under the first name,
 * the one-liner, in a thin box. A block cursor blinks after the handle.
 * d = { name, role, handle, line }
 */
export function heroCard(d, t) {
  const W = widthOf(t);
  const c = new Card();
  const h = 188;
  const first = d.name.split(' ')[0];
  const ruleW = measure(first, 'display', 50, -0.04) + 2;
  const css = `${RISE}
.rule{transform-origin:33px 0;animation:draw .9s ${EASE} .45s backwards}@keyframes draw{from{transform:scaleX(0)}}
.cur{animation:blink 1.1s steps(1) infinite}@keyframes blink{50%{opacity:0}}
@media (prefers-reduced-motion:reduce){.r,.rule,.cur{animation:none}}`;
  const body = `<rect x=".5" y=".5" width="${W - 1}" height="${h - 1}" fill="none" stroke="${t.line}"/>
${c.text(d.role.toUpperCase(), 33, 50, 'mono', 11, t.dim, { ls: 0.1, attrs: `class="r" ${delay(0.05)}` })}
${c.text(d.handle, W - 41, 50, 'mono', 11, t.accent, { ls: 0.06, anchor: 'end', attrs: `class="r" ${delay(0.05)}` })}
<rect class="cur" x="${W - 37}" y="41" width="5" height="11" fill="${t.accent}"/>
${c.text(d.name, 31, 106, 'display', 50, t.fg, { ls: -0.04, attrs: `class="r" ${delay(0.12)}` })}
<rect class="rule" x="33" y="121" width="${ruleW.toFixed(1)}" height="3" fill="${t.accent}"/>
${c.text(d.line, 33, 150, 'sans', 13, t.dim, { attrs: `class="r" ${delay(0.3)}` })}`;
  return c.svg(W, h, `${d.name} (${d.handle}). ${d.role}. ${d.line}`, body, css);
}

/** A plain paragraph in the body style, wrapped to the column. */
export function paragraphCard(str, t) {
  const W = widthOf(t);
  const c = new Card();
  const lines = wrap(str, 'sans', 15, W);
  const h = 8 + lines.length * 22;
  const body = lines.map((l, i) => c.text(l, 0, 17 + i * 22, 'sans', 15, t.dim)).join('');
  return c.svg(W, h, str, body);
}

/** A section heading: the number in the accent, the title in Bricolage, with room above it. */
export function headingCard(n, title, t) {
  const W = widthOf(t);
  const c = new Card();
  const h = 50;
  const nw = measure(n, 'mono', 11);
  const body = `${c.text(n, 0, 42, 'mono', 11, t.accent)}${c.text(title, nw + 14, 42, 'display', 24, t.fg, { ls: -0.03 })}`;
  return c.svg(W, h, title, `<g class="r">${body}</g>`, RISE + STILL('.r'));
}

/** Wrap `str` to lines no wider than `max` px. */
function wrap(str, face, size, max, ls = 0) {
  const lines = [];
  let cur = '';
  for (const word of str.split(' ')) {
    const next = cur ? `${cur} ${word}` : word;
    if (cur && measure(next, face, size, ls) > max) {
      lines.push(cur);
      cur = word;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

// A project's header is two images side by side: the text (links to the repo) and Download (links
// to the latest release), so each can be its own link.
const head = (t) => ({ left: Math.round(widthOf(t) * SPLIT), right: widthOf(t) - Math.round(widthOf(t) * SPLIT) });
const blurbLines = (p, t) => wrap(p.blurb, 'sans', 15, head(t).left - 8);
const tagLines = (p, t) => wrap(p.tags.join(' · '), 'mono', 11, head(t).left - 8, 0.04);
const headHeight = (p, t) => 84 + (blurbLines(p, t).length - 1) * 22 + (tagLines(p, t).length - 1) * 16;

/** Rule, title and release, the description and the tags. */
export function projectHead(p, t) {
  const c = new Card();
  const HEAD = head(t);
  const h = headHeight(p, t);
  const lines = blurbLines(p, t);
  const tw = measure(p.title, 'display', 19, -0.02);
  let body = `${rule(HEAD.left, t)}
${c.text(p.title, 0, 36, 'display', 19, t.fg, { ls: -0.02 })}
${p.release ? c.text(p.release, tw + 12, 36, 'mono', 11, t.faint) : ''}`;
  lines.forEach((l, i) => (body += c.text(l, 0, 61 + i * 22, 'sans', 15, t.dim)));
  tagLines(p, t).forEach((l, i) => (body += c.text(l, 0, 61 + (lines.length - 1) * 22 + 20 + i * 16, 'mono', 11, t.fainter, { ls: 0.04 })));
  return c.svg(HEAD.left, h, `${p.title}${p.release ? ` ${p.release}` : ''}. ${p.blurb} ${p.tags.join(', ')}.`, body);
}

export function projectDownload(p, t) {
  const c = new Card();
  const HEAD = head(t);
  const h = headHeight(p, t);
  const body = `${rule(HEAD.right, t)}${p.download ? c.text('Download', HEAD.right, 36, 'mono', 11, t.accent, { anchor: 'end' }) : ''}`;
  return c.svg(HEAD.right, h, p.download ? `Download ${p.title}` : p.title, body);
}

/** One "In progress" line: the name in the semibold body face, then the description. */
export function progressCard(u, t) {
  const W = widthOf(t);
  const c = new Card();
  const nw = measure(u.title, 'sansBold', 15);
  const desc = ` — ${u.blurb.charAt(0).toLowerCase()}${u.blurb.slice(1)}`;
  const fits = nw + measure(desc, 'sans', 15) <= W;
  // on a narrow card the description goes on its own line under the name
  const body = fits
    ? `${c.text(u.title, 0, 17, 'sansBold', 15, t.fg)}${c.text(desc, nw, 17, 'sans', 15, t.dim)}`
    : `${c.text(u.title, 0, 17, 'sansBold', 15, t.fg)}${wrap(desc.slice(3), 'sans', 15, W).map((l, i) => c.text(l, 0, 39 + i * 22, 'sans', 15, t.dim)).join('')}`;
  const h = fits ? 26 : 26 + wrap(desc.slice(3), 'sans', 15, W).length * 22;
  return c.svg(W, h, `${u.title}${desc}`, body);
}

/** The stack: a label per group and the logos in one quiet colour, a hairline between groups. */
export function stackCard(groups, logos, t) {
  const W = widthOf(t);
  const c = new Card();
  const narrow = W < 600;
  const size = narrow ? 28 : 32;
  const gap = narrow ? 12 : 20;
  const labelH = narrow ? 22 : 0; // narrow: the label gets its own line above the logos
  const rowH = narrow ? labelH + size + 26 : 64;
  const h = groups.length * rowH - (rowH - size - labelH) + 8;
  let body = '';
  groups.forEach(([label, items], gi) => {
    const top = 4 + gi * rowH;
    const y = top + labelH;
    if (gi) body += rule(W, t, top - (rowH - size - labelH) / 2);
    body += `<g class="r" ${delay(0.05 + gi * 0.08)}>${c.text(label.toUpperCase(), 0, narrow ? top + 11 : y + size / 2 + 4, 'mono', 11, t.faint, { ls: 0.1 })}`;
    items.forEach(([name, it], i) => {
      const x = (narrow ? 0 : 150) + i * (size + gap);
      const logo = it.slug && logos[it.slug];
      body += logo
        ? `<path transform="translate(${x} ${y}) scale(${size / 24})" fill="${t.dim}" d="${logo.path}"><title>${xml(name)}</title></path>`
        : c.text(it.label ?? name, x + size / 2, y + size / 2 + 7, 'mono', 20, t.dim, { anchor: 'middle' });
    });
    body += '</g>';
  });
  const label = 'Stack. ' + groups.map(([g, list]) => `${g}: ${list.map(([n]) => n).join(', ')}`).join('. ') + '.';
  return c.svg(W, h, label, body, RISE + STILL('.r'));
}

/**
 * Contributions, as in the design: "LAST 12 MONTHS" and the total in the accent, month and day
 * labels, one square per day in five strengths of the accent, and a Less-More legend. The columns
 * fade in left to right. weeks = GitHub's contributionCalendar.weeks
 */
const HEAT = {
  dark: ['#161A21', '#5C3320', '#93482A', '#CC6038', '#FF7A4D'],
  light: ['#EDEEF0', '#EFC6B7', '#E09A7F', '#D46C45', '#C9410F'],
};
export function contributionsCard(total, weeks, t, theme = 'dark') {
  const W = widthOf(t);
  const c = new Card();
  const colors = HEAT[theme];
  // A phone shows the last six months with bigger squares, and the total for those months.
  const months = W < 600 ? 6 : 12;
  if (months === 6) {
    weeks = weeks.slice(-26);
    total = weeks.reduce((n, w) => n + w.contributionDays.reduce((m, d) => m + d.contributionCount, 0), 0);
  }
  const left = 34;
  const step = (W - left) / weeks.length;
  const cell = step - 3;
  const top = 54;
  const gridBottom = top + 7 * step;
  const h = Math.ceil(gridBottom + 34);
  // Strength against the busiest day, like GitHub's own graph: most days sit in the first step.
  const max = Math.max(1, ...weeks.flatMap((w) => w.contributionDays.map((d) => d.contributionCount)));
  const level = (n) => (n <= 0 ? 0 : Math.min(4, 1 + Math.floor((n / max) * 4)));
  const totalText = `${total.toLocaleString('en-US')} CONTRIBUTIONS`;
  let body = `${c.text(`LAST ${months} MONTHS`, 0, 14, 'mono', 12, t.faint, { ls: 0.15 })}${c.text(totalText, W, 14, 'mono', 12, t.accent, { ls: 0.1, anchor: 'end' })}`;
  [['Mon', 1], ['Wed', 3], ['Fri', 5]].forEach(([d, row]) => (body += c.text(d, 0, top + row * step + cell - 2, 'mono', 10, t.faint)));
  let lastMonth = -1;
  weeks.forEach((w, wi) => {
    const x = left + wi * step;
    const first = w.contributionDays[0];
    const month = first ? new Date(`${first.date}T00:00:00Z`).getUTCMonth() : lastMonth;
    if (month !== lastMonth) {
      if (wi < weeks.length - 2) body += c.text(new Date(Date.UTC(2000, month, 1)).toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }), wi === 0 ? 0 : x, top - 10, 'mono', 10, t.faint);
      lastMonth = month;
    }
    let col = '';
    for (const d of w.contributionDays) {
      const y = top + new Date(`${d.date}T00:00:00Z`).getUTCDay() * step;
      col += `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${cell.toFixed(2)}" height="${cell.toFixed(2)}" rx="2" fill="${colors[level(d.contributionCount)]}"/>`;
    }
    body += `<g class="r" ${delay(0.1 + wi * 0.012)}>${col}</g>`;
  });
  // legend, right-aligned under the grid
  const ly = gridBottom + 12;
  const moreW = measure('More', 'mono', 10);
  let lx = W - moreW;
  body += c.text('More', W, ly + cell - 2, 'mono', 10, t.faint, { anchor: 'end' });
  for (let l = 4; l >= 0; l--) {
    lx -= 6 + cell;
    body += `<rect x="${lx.toFixed(2)}" y="${ly.toFixed(2)}" width="${cell.toFixed(2)}" height="${cell.toFixed(2)}" rx="2" fill="${colors[l]}"/>`;
  }
  body += c.text('Less', lx - 8, ly + cell - 2, 'mono', 10, t.faint, { anchor: 'end' });
  return c.svg(W, h, `${total.toLocaleString('en-US')} contributions in the last ${months} months`, body, RISE + STILL('.r'));
}
