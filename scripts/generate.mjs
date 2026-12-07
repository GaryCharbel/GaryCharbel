// Generates the profile README and its SVG cards from live GitHub data.
// Usage: GH_TOKEN=<token> node scripts/generate.mjs
// No dependencies. Edit the CONFIG block to change copy, skills or pinned repos.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CONFIG = {
  login: 'GaryCharbel',
  tagline: 'Full Stack Software Engineer',
  skills: ['Flutter', 'Dart', 'TypeScript', 'Next.js', 'Supabase', 'Shopify', 'Rust', 'Python'],
  // Repo names to pin, in order. Empty = the 4 most recently pushed public, non-fork repos.
  pinned: [],
  // Used only when a repo has no description on GitHub.
  descriptions: {
    'rosea-pos': 'Flutter desktop point-of-sale for beauty salons.',
    rosea: 'Salon platform backend: Supabase schema for reservations and back office.',
    'shopify-connect': 'Minimal scaffold for two-way stock sync between your app and Shopify.',
  },
};

const C = {
  panel: '#16151b',
  border: '#2a2735',
  card: '#211f2a',
  text: '#f4f2fa',
  muted: '#a09cb0',
  faint: '#6f6b80',
  accent: '#a78bfa',
  heat: ['#25232e', '#43327a', '#6d45c9', '#9a70f0', '#d4bfff'],
};
const FONT = `-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif`;
const W = 840;

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
if (!token) {
  console.error('Missing GH_TOKEN. Run: GH_TOKEN=$(gh auth token) node scripts/generate.mjs');
  process.exit(1);
}

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = (n) => (n >= 10000 ? `${Math.round(n / 1000)}k` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));

async function fetchData() {
  const query = `query($login:String!){user(login:$login){
    login name avatarUrl(size:192)
    pullRequests{totalCount}
    repositories(ownerAffiliations:OWNER,first:100,orderBy:{field:PUSHED_AT,direction:DESC}){
      totalCount
      nodes{name url isPrivate isFork description stargazerCount pushedAt
        languages(first:6,orderBy:{field:SIZE,direction:DESC}){nodes{name color}}}}
    contributionsCollection{contributionCalendar{totalContributions
      weeks{contributionDays{date contributionCount}}}}}}`;
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-readme' },
    body: JSON.stringify({ query, variables: { login: CONFIG.login } }),
  });
  const json = await res.json();
  if (!res.ok || json.errors || !json.data?.user) {
    console.error('GitHub API request failed:', res.status, JSON.stringify(json.errors ?? json));
    process.exit(1);
  }
  return json.data.user;
}

// Flutter projects are mostly generated C++/CMake by size; show the language actually written.
const BOILERPLATE = new Set(['C++', 'CMake', 'C', 'HTML', 'CSS', 'Swift', 'Kotlin', 'Objective-C']);
function mainLanguage(repo) {
  const langs = repo.languages.nodes;
  return langs.find((l) => !BOILERPLATE.has(l.name)) ?? langs[0] ?? null;
}

function wrap(text, max, maxLines) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    if ((line + ' ' + word).trim().length > max) {
      lines.push(line);
      line = word;
    } else line = (line + ' ' + word).trim();
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = lines[maxLines - 1].replace(/[\s.,;:]+$/, '').slice(0, max - 1) + '…';
  }
  return lines;
}

const svg = (w, h, title, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}" font-family="${FONT}">
<title>${esc(title)}</title>
<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="18" fill="${C.panel}" stroke="${C.border}"/>
${body}
</svg>
`;

const ICONS = {
  repo: `<path d="M6 4h11a1 1 0 0 1 1 1v14H7a2 2 0 0 1-2-2V5a1 1 0 0 1 1-1z"/><path d="M5 17a2 2 0 0 1 2-2h11"/>`,
  pr: `<circle cx="7" cy="6" r="2"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/><path d="M7 8v8"/><path d="M17 16v-6a3 3 0 0 0-3-3h-2"/>`,
  grid: `<rect x="5" y="5" width="5.5" height="5.5" rx="1.2"/><rect x="13.5" y="5" width="5.5" height="5.5" rx="1.2"/><rect x="5" y="13.5" width="5.5" height="5.5" rx="1.2"/><rect x="13.5" y="13.5" width="5.5" height="5.5" rx="1.2"/>`,
  code: `<path d="M9 8l-4 4 4 4"/><path d="M15 8l4 4-4 4"/>`,
};
const icon = (name, x, y, size, fill) =>
  `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${size * 0.27}" fill="${fill}"/>
<g transform="translate(${x + (size - 24) / 2} ${y + (size - 24) / 2})" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</g>`;

// SVGs shown through <img> cannot load external files, so the avatar is embedded.
async function fetchAvatar(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const type = res.headers.get('content-type') || 'image/png';
    return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`;
  } catch (err) {
    console.warn(`Could not download the avatar (${err.message}); the header will be generated without it.`);
    return null;
  }
}

function headerSvg(user, stats, avatar) {
  const pad = 32;
  const av = 88;
  const tx = avatar ? pad + av + 22 : pad;
  const picture = avatar
    ? `<clipPath id="av"><rect x="${pad}" y="32" width="${av}" height="${av}" rx="24"/></clipPath>
<image href="${avatar}" x="${pad}" y="32" width="${av}" height="${av}" clip-path="url(#av)" preserveAspectRatio="xMidYMid slice"/>
<rect x="${pad}" y="32" width="${av}" height="${av}" rx="24" fill="none" stroke="${C.border}" stroke-width="1.5"/>`
    : '';
  let chips = '';
  let cx = pad;
  for (const skill of CONFIG.skills) {
    const w = Math.round(skill.length * 6.7 + 22);
    chips += `<rect x="${cx}" y="142" width="${w}" height="24" rx="12" fill="${C.card}" stroke="${C.border}"/>
<text x="${cx + w / 2}" y="158.5" font-size="11.5" font-weight="600" fill="${C.muted}" text-anchor="middle">${esc(skill)}</text>\n`;
    cx += w + 8;
  }
  const gap = 14;
  const tw = (W - pad * 2 - gap * 3) / 4;
  const tiles = stats
    .map((s, i) => {
      const x = pad + i * (tw + gap);
      return `<rect x="${x}" y="190" width="${tw}" height="68" rx="14" fill="${C.card}"/>
${icon(s.icon, x + 14, 204, 40, s.color)}
<text x="${x + 66}" y="219" font-size="12" fill="${C.muted}">${esc(s.label)}</text>
<text x="${x + 66}" y="244" font-size="21" font-weight="700" fill="${C.text}">${esc(fmt(s.value))}</text>`;
    })
    .join('\n');
  const name = (user.name || user.login).trim();
  return svg(
    W,
    290,
    `${name} (@${user.login}): ${CONFIG.tagline}. ${stats.map((s) => `${s.label}: ${s.value}`).join(', ')}.`,
    `${picture}
<text x="${tx}" y="68" font-size="30" font-weight="700" fill="${C.text}">${esc(name)}</text>
<text x="${tx}" y="92" font-size="14" font-weight="600" fill="${C.accent}">@${esc(user.login)}</text>
<text x="${tx}" y="115" font-size="14" fill="${C.muted}">${esc(CONFIG.tagline)}</text>
${chips}${tiles}`,
  );
}

function pinSvg(repo) {
  const w = 412;
  const h = 136;
  const lang = mainLanguage(repo);
  const desc =
    repo.description ||
    CONFIG.descriptions[repo.name] ||
    repo.languages.nodes.map((l) => l.name).slice(0, 4).join(' · ') ||
    'No description yet.';
  const lines = wrap(desc, 52, 2)
    .map((l, i) => `<text x="80" y="${64 + i * 18}" font-size="12.5" fill="${C.muted}">${esc(l)}</text>`)
    .join('\n');
  const updated = new Date(repo.pushedAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
  let footer = '';
  let fx = 24;
  if (lang) {
    footer += `<circle cx="${fx + 5}" cy="111" r="5" fill="${lang.color || C.accent}"/>
<text x="${fx + 17}" y="115" font-size="12" fill="${C.muted}">${esc(lang.name)}</text>`;
    fx += 17 + lang.name.length * 6.6 + 18;
  }
  if (repo.stargazerCount > 0) {
    footer += `<path transform="translate(${fx} 103.5) scale(0.62)" fill="none" stroke="${C.muted}" stroke-width="2" stroke-linejoin="round" d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/>
<text x="${fx + 20}" y="115" font-size="12" fill="${C.muted}">${fmt(repo.stargazerCount)}</text>`;
  }
  footer += `<text x="${w - 24}" y="115" font-size="12" fill="${C.faint}" text-anchor="end">Updated ${esc(updated)}</text>`;
  return svg(
    w,
    h,
    `${repo.name}: ${desc}`,
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b79cff"/><stop offset="1" stop-color="#7c4ddb"/></linearGradient></defs>
${icon('repo', 22, 22, 44, 'url(#g)')}
<text x="80" y="42" font-size="16" font-weight="650" fill="${C.text}">${esc(repo.name)}</text>
${lines}
${footer}`,
  );
}

function heatmapSvg(calendar) {
  const pad = 24;
  const cell = 12;
  const step = 15;
  const weeks = calendar.weeks;
  const gx = Math.round((W - (weeks.length * step - (step - cell))) / 2);
  const gy = 82;
  const counts = weeks.flatMap((w) => w.contributionDays.map((d) => d.contributionCount)).filter((n) => n > 0).sort((a, b) => a - b);
  const q = (p) => counts[Math.min(counts.length - 1, Math.floor(counts.length * p))] ?? 0;
  const cuts = [q(0.25), q(0.5), q(0.75)];
  const level = (n) => (n === 0 ? 0 : n <= cuts[0] ? 1 : n <= cuts[1] ? 2 : n <= cuts[2] ? 3 : 4);

  let cells = '';
  let months = '';
  let lastMonth = -1;
  let lastLabelX = -100;
  weeks.forEach((week, wi) => {
    const first = new Date(week.contributionDays[0].date + 'T00:00:00Z');
    const x = gx + wi * step;
    if (first.getUTCMonth() !== lastMonth) {
      lastMonth = first.getUTCMonth();
      if (x - lastLabelX > 34 && wi < weeks.length - 2) {
        months += `<text x="${x}" y="${gy - 10}" font-size="11" fill="${C.faint}">${first.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })}</text>`;
        lastLabelX = x;
      }
    }
    for (const day of week.contributionDays) {
      const dow = new Date(day.date + 'T00:00:00Z').getUTCDay();
      cells += `<rect x="${x}" y="${gy + dow * step}" width="${cell}" height="${cell}" rx="3.5" fill="${C.heat[level(day.contributionCount)]}"/>`;
    }
  });

  const ly = gy + 7 * step + 12;
  const lx = W - pad - 5 * step - 38;
  const legend =
    `<text x="${lx - 8}" y="${ly + 10}" font-size="11" fill="${C.faint}" text-anchor="end">Less</text>` +
    C.heat.map((c, i) => `<rect x="${lx + i * step}" y="${ly}" width="${cell}" height="${cell}" rx="3.5" fill="${c}"/>`).join('') +
    `<text x="${lx + 5 * step + 5}" y="${ly + 10}" font-size="11" fill="${C.faint}">More</text>`;
  const total = calendar.totalContributions.toLocaleString('en-US');
  return svg(
    W,
    ly + cell + 24,
    `${total} contributions in the last year`,
    `<text x="${pad + 4}" y="44" font-size="16" font-weight="650" fill="${C.text}">${total} <tspan fill="${C.muted}" font-weight="400">contributions in the last year</tspan></text>
${months}
${cells}
${legend}`,
  );
}

function readme(user, pins) {
  const name = (user.name || user.login).trim();
  const cards = pins
    .map((r, i) => `  <a href="${r.url}"><img src="assets/pin-${i + 1}.svg" width="49%" alt="${esc(r.name)}"></a>`)
    .join('\n');
  return `<!-- Generated by scripts/generate.mjs. Edit the CONFIG block there, not this file. -->
<div align="center">
  <img src="assets/header.svg" width="100%" alt="${esc(name)} (@${esc(user.login)}). ${esc(CONFIG.tagline)}">
</div>

<div align="center">
${cards}
</div>

<div align="center">
  <img src="assets/contributions.svg" width="100%" alt="${user.contributionsCollection.contributionCalendar.totalContributions} contributions in the last year">
</div>
`;
}

const user = await fetchData();
const repos = user.repositories.nodes;
const candidates = repos.filter((r) => !r.isPrivate && r.name !== user.login);
const pins = (
  CONFIG.pinned.length
    ? CONFIG.pinned.map((n) => candidates.find((r) => r.name === n)).filter(Boolean)
    : candidates.filter((r) => !r.isFork)
).slice(0, 4);
const languages = new Set(repos.filter((r) => !r.isFork).map((r) => mainLanguage(r)?.name).filter(Boolean));
const calendar = user.contributionsCollection.contributionCalendar;

// Totals that include private repositories need a token that can see them. The default
// Actions token cannot, so those totals are cached in assets/stats.json whenever a run
// has full access, and reused on public-only runs instead of dropping to public counts.
const out = join(root, 'assets');
await mkdir(out, { recursive: true });
const cachePath = join(out, 'stats.json');
let totals = {
  repositories: user.repositories.totalCount,
  pullRequests: user.pullRequests.totalCount,
  languages: languages.size,
};
if (repos.some((r) => r.isPrivate)) {
  await writeFile(cachePath, JSON.stringify(totals, null, 2) + '\n');
} else {
  try {
    const cached = JSON.parse(await readFile(cachePath, 'utf8'));
    for (const key of Object.keys(totals)) totals[key] = Math.max(totals[key], cached[key] ?? 0);
    console.log('Public-only token: reusing cached private-inclusive totals from assets/stats.json.');
  } catch {
    console.log('Public-only token and no assets/stats.json cache: totals cover public repositories only.');
  }
}

const stats = [
  { label: 'Repositories', value: totals.repositories, icon: 'repo', color: '#8b7cf6' },
  { label: 'Pull requests', value: totals.pullRequests, icon: 'pr', color: '#ec5f9c' },
  { label: 'Contributions', value: calendar.totalContributions, icon: 'grid', color: '#38b6e8' },
  { label: 'Languages', value: totals.languages, icon: 'code', color: '#34c796' },
];

await writeFile(join(out, 'header.svg'), headerSvg(user, stats, await fetchAvatar(user.avatarUrl)));
await writeFile(join(out, 'contributions.svg'), heatmapSvg(calendar));
await Promise.all(pins.map((r, i) => writeFile(join(out, `pin-${i + 1}.svg`), pinSvg(r))));
await writeFile(join(root, 'README.md'), readme(user, pins));
console.log(`Wrote header, contributions, ${pins.length} pinned cards and README.md for @${user.login}.`);
