// Generates the profile README and its SVG cards from live GitHub data.
// Usage: GH_TOKEN=<token> node scripts/generate.mjs
// No dependencies. Edit the CONFIG block to change the copy, languages or projects.
// Languages and stacks are detected from the repositories themselves (see STACK_RULES).

import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ACTIONS, derive, loadState } from './mascot.mjs';
import { P, doc, flipbook, frame, icon, mood, text, textWidth } from './pixel.mjs';

const CONFIG = {
  login: 'GaryCharbel',
  tagline: 'Full Stack Software Engineer',
  // Languages for the inventory's LANGUAGES pouch, in this order. One shows only when it is
  // detected in my repos; every detected stack is shown (see ITEM for the pouches).
  languages: ['Java', 'TypeScript', 'JavaScript', 'Dart', 'Rust', 'Python', 'Swift', 'C#'],
  // Projects, shown as game levels in order: a level bar (title, tags, the latest release),
  // then a big framed recording of the real app with a short caption, and one fold-out with the
  // details, an extra still and the download link. Media live in assets/showcase and are framed
  // by scripts/frame_media.py --pixel. slug names the card file; color tints LEVEL NN.
  showcases: [
    {
      slug: 'mascot-clock',
      repo: 'rainmeter-widget',
      title: 'Mascot Clock',
      color: '#38c8e8',
      blurb: 'Pixel Rainmeter clock with media controls, now playing and a cover-tinted visualizer.',
      tags: ['Rainmeter', 'Python', 'WinRT', 'AudioLevel'],
      // The latest release tag (e.g. v1.4.0) is added as the last chip automatically.
      preview: 'assets/showcase/mascot-clock-live.webp', // mascot-clock.gif, framed with --live
      previewAlt: 'Mascot Clock running: pixel clock, Spotify now playing and a live visualizer',
      previewCaption: 'Live on my desktop: the clock, what is playing, and a visualizer tinted from the cover art.',
      still: 'assets/showcase/mascot-clock-desktop.webp',
      stillAlt: 'Mascot Clock on a vertical monitor under the crowned mascot wallpaper',
      stillCaption: 'On my vertical monitor',
      // Optional fold-out listing recent features, with one screenshot.
      whatsNew: {
        summary: "What's new in v1.4",
        image: 'assets/showcase/mascot-clock-controls.webp',
        imageAlt: 'Two now-playing cards with previous, play-pause and next buttons and a progress bar',
        // Each group is a bold heading and its bullet points.
        groups: [
          {
            title: 'v1.4',
            points: [
              'Three downloads: the full widget, a Standalone one with Python bundled (nothing else to install), and a Lite clock-and-visualizer one',
              'Releases build themselves, and every release ships all three packages with SHA-256 checksums',
              'Switching packages keeps your settings',
            ],
          },
          {
            title: 'v1.3',
            points: [
              'Previous, play/pause and next buttons on every now-playing card; click the cover to toggle, scroll to skip',
              'A progress bar with elapsed and total time that glides smoothly (hidden for live streams)',
              'Visualizer blocks tinted from the current cover art, with the red peak kept',
              'A pixel settings panel: lock, 12/24-hour, now playing, visualizer and cover tint',
              'One-click setup: the bridge installs its own packages and explains any error',
              'The card hides itself if the bridge stops, instead of showing a finished track',
            ],
          },
        ],
      },
      download: { label: 'Download the latest release', path: 'releases/latest' },
    },
    {
      slug: 'personal-os',
      repo: 'personal-os',
      title: 'Personal OS',
      color: '#6ea2ff',
      blurb: 'A local-first desktop command center for tasks, calendar and reminders, in Flutter.',
      tags: ['Flutter', 'Dart', 'SQLite', 'Riverpod'],
      preview: 'assets/showcase/personal-os-demo.webp', // the app's README demo, framed at 840 px
      previewAlt: 'Personal OS tour: Overview, My Day, tasks list and board, calendar, reminders, projects, notes, quick capture and the light theme',
      previewCaption: 'The real app on sample data, page transitions and all. Open source for Windows, macOS and Linux.',
      whatsNew: {
        summary: 'What it does',
        image: 'assets/showcase/personal-os-light.webp',
        imageAlt: 'Personal OS Overview in the light theme with a violet accent',
        groups: [
          {
            points: [
              'Overview and My Day: today\'s numbers, the schedule with a live "now" line, and a plan for the day in one click',
              'Tasks as a list, a Kanban board, a calendar or a timeline, with subtasks, repeats, reminders and dependencies',
              'Calendar with month, week, day and agenda views, repeating events and drag to reschedule',
              'Quick capture from any app (Ctrl+Shift+Space): "tomorrow at 3 PM #design !!" becomes a dated, tagged, high-priority task',
              'Native reminders with snooze that survive restarts',
              'Local-first: one SQLite file, automatic backups, no account and no telemetry',
              'Next: notes, habits, focus and JARVIS, an optional voice assistant',
            ],
          },
        ],
      },
      download: { label: 'Download for Windows, macOS or Linux', path: 'releases/latest' },
    },
    {
      slug: 'touchbar-customizations',
      repo: 'macos-touchbar-customizations',
      title: 'Touchbar Customizations',
      color: '#e8b23e',
      blurb: 'A pixel Touch Bar row in every app: launcher, Spotify, Discord, volume, clock, mascot.',
      tags: ['Swift', 'AppKit', 'Touch Bar', 'XcodeGen', 'Discord'],
      preview: 'assets/showcase/touchbar-row.webp', // the app repo's assets/row-hero.gif, split in two rows
      previewAlt: 'The Touch Bar row in two halves: ESC and the app launcher with running dots; volume, Discord in a call (channel GENERAL), the crowned mascot and a pixel clock with red seconds',
      previewCaption: 'My real Touch Bar, captured with screencapture -b and shown as two halves of the one row.',
      whatsNew: {
        summary: "What's new in v0.2.0",
        groups: [
          {
            title: 'v0.2.0',
            points: [
              'A Discord widget: its icon opens Discord and shows the unread dot or count',
              'Mute and deafen buttons during a call, pressing Discord\'s own Touch Bar buttons through Accessibility',
              'Optional voice status on the full-width row: the channel name and who is speaking, through your own Discord app',
              'A second opt-in network exception, off by default: the Discord sign-in to discord.com, with the token in the Keychain',
            ],
          },
          {
            title: 'v0.1.0',
            points: [
              'One row on the Touch Bar in every app; double-press Control to switch to the system bar',
              'Six built-in widgets: Esc, an app launcher, Spotify now playing with buttons, volume, a mascot whose mood follows the Mac, and a pixel clock',
              'Silkscreen pixel type in violet and lavender, red only for what is live',
              'No network access except opt-in Spotify covers; no telemetry',
              'Universal build for Intel and Apple Silicon, with SHA-256 checksums',
            ],
          },
        ],
      },
      download: { label: 'Download the latest release', path: 'releases/latest' },
    },
  ],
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

async function gql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-readme' },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.data?.user) {
    console.error('GitHub API request failed:', res.status, JSON.stringify(json.errors ?? json));
    process.exit(1);
  }
  return json.data.user;
}

async function fetchUser() {
  return gql(
    `query($login:String!){user(login:$login){
      login name avatarUrl(size:192)
      contributionsCollection{contributionCalendar{totalContributions
        weeks{contributionDays{date contributionCount}}}}}}`,
    { login: CONFIG.login },
  );
}

// Every repository the account owns, collaborates on or reaches through an organisation,
// with the root manifests that reveal which frameworks each one uses.
async function fetchRepos() {
  const blob = (alias, path) => `${alias}:object(expression:"HEAD:${path}"){... on Blob{text}}`;
  const query = `query($login:String!,$after:String){user(login:$login){
    repositories(ownerAffiliations:[OWNER,COLLABORATOR,ORGANIZATION_MEMBER],first:40,after:$after,orderBy:{field:PUSHED_AT,direction:DESC}){
      pageInfo{hasNextPage endCursor}
      nodes{name url isPrivate isFork description stargazerCount pushedAt owner{login} latestRelease{tagName}
        languages(first:15,orderBy:{field:SIZE,direction:DESC}){nodes{name color}}
        ${blob('pkg', 'package.json')} ${blob('pub', 'pubspec.yaml')} ${blob('pom', 'pom.xml')}
        ${blob('gradle', 'build.gradle')} ${blob('cargo', 'Cargo.toml')} ${blob('req', 'requirements.txt')}
        tree:object(expression:"HEAD:"){... on Tree{entries{name}}}}}}}`;
  const repos = [];
  let after = null;
  do {
    const page = (await gql(query, { login: CONFIG.login, after })).repositories;
    repos.push(...page.nodes);
    after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (after);
  return repos;
}

// A stack counts when at least one repository matches its rule.
const STACK_RULES = {
  Flutter: (r) => r.langs.has('Dart') || /\bflutter:/.test(r.pub),
  React: (r) => r.npm.has('react'),
  'Next.js': (r) => r.npm.has('next'),
  SvelteKit: (r) => r.npm.has('@sveltejs/kit'),
  Vite: (r) => r.npm.has('vite'),
  'Tailwind CSS': (r) => r.npm.has('tailwindcss'),
  'Node.js': (r) => r.hasPkg && !['react', 'next', 'svelte', 'vite'].some((d) => r.npm.has(d)),
  'Discord.js': (r) => r.npm.has('discord.js'),
  Tauri: (r) => r.npm.has('@tauri-apps/api'),
  Supabase: (r) => r.npm.has('@supabase/supabase-js') || /supabase_flutter/.test(r.pub) || r.files.has('supabase'),
  Firebase: (r) => r.npm.has('firebase') || /firebase_core/.test(r.pub) || r.files.has('firebase.json'),
  PostgreSQL: (r) => r.npm.has('pg') || r.langs.has('PLpgSQL'),
  MySQL: (r) => r.npm.has('mysql2') || /mysql/i.test(r.cargo + r.req),
  '.NET': (r) => r.langs.has('C#'),
  'Spring Boot': (r) => /spring-boot/.test(r.pom + r.gradle),
  Shopify: (r) => r.langs.has('Liquid') || [...r.npm].some((d) => d.startsWith('@shopify/')),
  Docker: (r) => r.langs.has('Dockerfile'),
};

// Platform folders that `flutter create` generates; not languages the project was written in.
const FLUTTER_SCAFFOLD = new Set(['C++', 'CMake', 'C', 'Swift', 'Kotlin', 'Objective-C', 'Ruby']);

function analyse(repos) {
  const languages = new Set();
  const stackCounts = new Map();
  for (const repo of repos) {
    if (repo.isFork) continue;
    let deps = {};
    try {
      const pkg = JSON.parse(repo.pkg?.text ?? '{}');
      deps = { ...pkg.dependencies, ...pkg.devDependencies };
    } catch {
      // An unparseable package.json just contributes no dependencies.
    }
    const facts = {
      langs: new Set(repo.languages.nodes.map((l) => l.name)),
      npm: new Set(Object.keys(deps)),
      hasPkg: Boolean(repo.pkg),
      pub: repo.pub?.text ?? '',
      pom: repo.pom?.text ?? '',
      gradle: repo.gradle?.text ?? '',
      cargo: repo.cargo?.text ?? '',
      req: repo.req?.text ?? '',
      files: new Set((repo.tree?.entries ?? []).map((e) => e.name)),
    };
    const isFlutter = facts.langs.has('Dart');
    for (const lang of facts.langs) if (!(isFlutter && FLUTTER_SCAFFOLD.has(lang))) languages.add(lang);
    for (const [name, rule] of Object.entries(STACK_RULES)) {
      if (rule(facts)) stackCounts.set(name, (stackCounts.get(name) ?? 0) + 1);
    }
  }
  const stacks = [...stackCounts].sort((a, b) => b[1] - a[1]).map(([name]) => name);
  return { languages: [...languages].sort(), stacks };
}

// ===================================================================================== cards
// Everything below draws the pixel cards with scripts/pixel.mjs (Silkscreen text, the crowned
// mascot from the Touch Bar app, stepped frames) and writes the README.

const ITEM = {
  // Languages (shown only when detected and listed in CONFIG.languages)
  Java: { slug: 'openjdk', pouch: 'LANGUAGES' },
  TypeScript: { slug: 'typescript', pouch: 'LANGUAGES' },
  JavaScript: { slug: 'javascript', pouch: 'LANGUAGES' },
  Dart: { slug: 'dart', pouch: 'LANGUAGES' },
  Rust: { slug: 'rust', pouch: 'LANGUAGES' },
  Python: { slug: 'python', pouch: 'LANGUAGES' },
  Swift: { slug: 'swift', pouch: 'LANGUAGES' },
  'C#': { label: 'C#', color: '#b98cff', pouch: 'LANGUAGES' },
  PHP: { slug: 'php', pouch: 'LANGUAGES' },
  Kotlin: { slug: 'kotlin', pouch: 'LANGUAGES' },
  Go: { slug: 'go', pouch: 'LANGUAGES' },
  'C++': { slug: 'cplusplus', pouch: 'LANGUAGES' },
  // Stacks (every detected one is shown)
  React: { slug: 'react', pouch: 'FRONTEND' },
  'Next.js': { slug: 'nextdotjs', pouch: 'FRONTEND' },
  SvelteKit: { slug: 'svelte', pouch: 'FRONTEND' },
  'Tailwind CSS': { slug: 'tailwindcss', pouch: 'FRONTEND' },
  Vite: { slug: 'vite', pouch: 'FRONTEND' },
  'Spring Boot': { slug: 'springboot', pouch: 'BACKEND' },
  'Node.js': { slug: 'nodedotjs', pouch: 'BACKEND' },
  '.NET': { slug: 'dotnet', pouch: 'BACKEND' },
  'Discord.js': { slug: 'discorddotjs', pouch: 'BACKEND' },
  PostgreSQL: { slug: 'postgresql', pouch: 'DATA' },
  MySQL: { slug: 'mysql', pouch: 'DATA' },
  Supabase: { slug: 'supabase', pouch: 'DATA' },
  Firebase: { slug: 'firebase', pouch: 'DATA' },
  Flutter: { slug: 'flutter', pouch: 'MOBILE / DESKTOP' },
  Tauri: { slug: 'tauri', pouch: 'MOBILE / DESKTOP' },
  Docker: { slug: 'docker', pouch: 'TOOLS' },
  Shopify: { slug: 'shopify', pouch: 'TOOLS' },
};
const POUCHES = ['LANGUAGES', 'FRONTEND', 'BACKEND', 'DATA', 'MOBILE / DESKTOP', 'TOOLS'];
const LOGOS = JSON.parse(await readFile(new URL('./data/stack-icons.json', import.meta.url), 'utf8'));

// Dark brand colours are lifted toward white so every logo reads on the dark slot.
function readable(hex) {
  const c = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const lum = (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
  if (lum < 0.08) return P.white;
  const t = lum < 0.3 ? 0.6 : lum < 0.5 ? 0.35 : 0;
  return '#' + c.map((v) => Math.round(v + (255 - v) * t).toString(16).padStart(2, '0')).join('');
}

// The inventory: every item with its pouch. The HUD counts come from here, so they always match.
function inventoryItems(totals) {
  const langs = CONFIG.languages.filter((l) => totals.languages.includes(l) && ITEM[l]);
  const stacks = totals.stacks.map((s) => [s, ITEM[s] ?? { label: s.slice(0, 3).toUpperCase(), color: P.lav, pouch: 'TOOLS' }]);
  const items = [...langs.map((l) => [l, ITEM[l]]), ...stacks];
  return POUCHES.map((p) => [p, items.filter(([, it]) => it.pouch === p)]).filter(([, list]) => list.length);
}

// ---------------------------------------------------------------------------------- hero
const scan = `<defs><pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="#ffffff" opacity=".03"/></pattern></defs>`;

function moodFrames(name) {
  const f = (m, i) => mood(m).frames[i].rect;
  const sheetMs = (m, i, fallback) => mood(m).frames[i].durationMs || fallback;
  if (name === 'happy')
    return [0, 1, 2, 0, 1, 2].map((i) => ({ rect: f('happy', i), ms: 160 }))
      .concat([{ rect: f('idle', 0), ms: 1400 }, { rect: f('idle', 1), ms: 700 }]);
  if (name === 'music')
    return [0, 1, 2].map((i) => ({ rect: f('music', i), ms: 150 })).concat([{ rect: f('music', 3), ms: 1700 }]);
  if (name === 'sleep') return mood('sleep').frames.map((fr, i) => ({ rect: fr.rect, ms: sheetMs('sleep', i, 900) }));
  // idle: breathe, then blink now and then
  return [
    { rect: f('idle', 0), ms: 1200 }, { rect: f('idle', 1), ms: 800 }, { rect: f('idle', 0), ms: 1200 }, { rect: f('idle', 1), ms: 800 },
    { rect: f('idle', 0), ms: 900 }, ...mood('blink').frames.map((fr) => ({ rect: fr.rect, ms: Math.max(80, fr.durationMs * 2) })),
    { rect: f('idle', 0), ms: 600 },
  ];
}

function heroSvg(user, stats, state) {
  const h = 300;
  const s = 7;
  const mx = 36;
  const my = 62;
  const stars = [[40, 30], [300, 22], [520, 40], [790, 28], [700, 92], [470, 150], [90, 285], [610, 272], [800, 200], [250, 278], [560, 210]]
    .map(([x, y], i) => `<rect class="tw" style="animation-delay:${(i * 0.37).toFixed(2)}s" x="${x}" y="${y}" width="3" height="3" fill="${P.lav}"/>`)
    .join('');
  const book = moodFrames(state.mood);
  const fb = flipbook('m', book, mx, my, s);
  const hudW = Math.max(136, ...stats.map((st) => textWidth(st.label, 2) + 24));
  const hud = stats
    .map((st, i) => {
      const x = 300 + (i % 2) * (hudW + 14);
      const y = 160 + Math.floor(i / 2) * 60;
      return frame(x, y, hudW, 52, 3, '#0f0b24', P.edge) + text(st.label, x + 12, y + 9, 2, P.dim) + text(st.value, x + 12, y + 25, 3, st.color);
    })
    .join('\n');
  let hearts = '';
  for (let i = 0; i < 5; i++) hearts += icon('heart', mx + i * 26, 210, 3, i < state.hearts ? P.red : '#3a2048');
  const name = (user.name || user.login).trim().toUpperCase();
  const nameScale = textWidth(name, 5) <= W - 330 ? 5 : 4;
  const body = `${scan}${fb.defs}
<style>
${fb.style}.tw{opacity:.15;animation:tw 2.6s ease-in-out infinite}@keyframes tw{50%{opacity:.75}}
.blink{animation:blink 1.2s step-end infinite}@keyframes blink{50%{opacity:0}}
@media (prefers-reduced-motion:reduce){.tw,.blink{animation:none}}
</style>
${frame(0, 0, W, h, 6, P.bg, P.edge, P.hi)}<rect x="6" y="12" width="${W - 12}" height="${h - 24}" fill="url(#scan)"/>
${stars}
<path fill="#000" opacity=".4" d="M${mx + 3 * s} ${my + 15 * s + 8}h${24 * s}v${s}h${-24 * s}z"/>
${fb.body}
${hearts}${text(state.word, mx + 140, 212, 2, state.color)}
${text(state.last ? `LAST VISITOR: ${state.last}` : 'NO VISITORS YET', mx, 244, 2, P.dim)}
${text('PLAYER 1', 300, 36, 2, P.dim)}
${text(name, 300, 54, nameScale, P.white)}
${text(CONFIG.tagline.toUpperCase(), 300, 96, textWidth(CONFIG.tagline.toUpperCase(), 3) <= W - 330 ? 3 : 2, P.lav)}
<g class="blink">${text('PRESS START', 300, 128, 2, P.gold)}</g>
${hud}`;
  return doc(W, h, `${user.name || user.login} (@${user.login}): ${CONFIG.tagline}. ${stats.map((st) => `${st.label.toLowerCase()} ${st.value}`).join(', ')}. The mascot is ${state.word.toLowerCase()}.`, body);
}

// ----------------------------------------------------------------------------- inventory
function inventorySvg(pouches) {
  const slot = 52;
  const gap = 6;
  const perRow = 6;
  const colW = 384;
  const colX = [28, 28 + colW + 16];
  const top = 56;
  let body = '';
  let y = top;
  const pos = [];
  // The first pouch (languages) spans the full width; the others sit in pairs.
  const rows = [[pouches[0]], ...Array.from({ length: Math.ceil((pouches.length - 1) / 2) }, (_, i) => pouches.slice(1 + i * 2, 3 + i * 2))];
  for (const pair of rows) {
    const full = pair.length === 1 && pair === rows[0];
    const per = full ? 13 : perRow;
    const rowH = Math.max(...pair.map(([, list]) => 32 + Math.ceil(list.length / per) * (slot + gap) + 8));
    pair.forEach(([label, list], j) => {
      const x0 = colX[j];
      const pw = full ? colW * 2 + 16 : colW;
      body += frame(x0, y, pw, rowH, 3, P.pouch, P.edgeSoft);
      body += text(label, x0 + 14, y + 12, 2, P.gold) + text(String(list.length), x0 + pw - 14, y + 12, 2, P.dim, { anchor: 'end' });
      list.forEach(([name, it], k) => {
        const x = x0 + 12 + (k % per) * (slot + gap);
        const sy = y + 32 + Math.floor(k / per) * (slot + gap);
        pos.push([x, sy]);
        body += frame(x, sy, slot, slot, 3, P.slot, P.edge);
        const logo = it.slug && LOGOS[it.slug];
        if (logo) {
          const sz = 26;
          body += `<path transform="translate(${x + (slot - sz) / 2} ${sy + (slot - sz) / 2}) scale(${sz / 24})" shape-rendering="geometricPrecision" fill="${readable(logo.hex)}" d="${logo.path}"/>`;
        } else {
          const lbl = it.label ?? name;
          body += text(lbl, x + slot / 2, sy + slot / 2 - 5, 2, it.color ?? P.lav, { anchor: 'middle' });
        }
      });
    });
    y += rowH + 10;
  }
  const h = y + 10;
  const total = pouches.reduce((n, [, l]) => n + l.length, 0);
  const cursor = `<g class="cur"><path fill="${P.gold}" d="M0 0h12v4H4v8H0z M${slot + 8} 0h-12v4h8v8h4z M0 ${slot + 8}h12v-4H4v-8H0z M${slot + 8} ${slot + 8}h-12v-4h8v-8h4z"/></g>`;
  // The cursor hops from item to item, like browsing a game's item menu.
  const n = pos.length;
  const keys = pos
    .map(([x, py], i) => `${((i / n) * 100).toFixed(3)}%{transform:translate(${x - 4}px,${py - 4}px)}`)
    .join('');
  const style = `<style>.cur{transform:translate(${pos[0][0] - 4}px,${pos[0][1] - 4}px);animation:cur ${(n * 0.7).toFixed(1)}s step-end infinite}@keyframes cur{${keys}}@media (prefers-reduced-motion:reduce){.cur{animation:none}}</style>`;
  const label = `Inventory, ${total} items. ` + pouches.map(([p, l]) => `${p.toLowerCase()}: ${l.map(([nm]) => nm).join(', ')}`).join('; ') + '.';
  return doc(W, h, label, `${style}
${frame(0, 0, W, h, 5, P.panel, P.edge, P.hi)}
${text('INVENTORY', 28, 22, 3, P.white)}${text(`${total} ITEMS`, W - 28, 24, 2, P.dim, { anchor: 'end' })}
${body}${cursor}`);
}

// ------------------------------------------------------------------------- action buttons
function buttonSvg(key, count, active) {
  const a = ACTIONS[key];
  const w = 200;
  const h = 56;
  const body = `${frame(0, 0, w, h, 4, active ? '#2a1d5e' : P.panel, active ? P.gold : P.edge, active ? '#3a2a7a' : P.hi)}
${icon(a.icon, 18, 18, 3, active ? P.gold : P.lav)}${text(a.label, 48, 20, 3, P.white)}${text(String(count), w - 18, 22, 2, P.dim, { anchor: 'end' })}`;
  return doc(w, h, `${a.label}: ${count}`, body);
}

// ---------------------------------------------------------------------------- level bars
function levelSvg(sc, n, release) {
  const h = 92;
  const play = 'PLAY >';
  const pw = textWidth(play, 3) + 36;
  const room = W - pw - 48; // everything left of the PLAY button
  // The release chip always shows: other tags give way first when space runs out.
  const chipW = (t) => textWidth(t.toUpperCase(), 2) + 20;
  const keep = [];
  let used = 28 + (release ? chipW(release) + 8 : 0);
  for (const t of sc.tags) {
    if (used + chipW(t) > room) break;
    keep.push(t);
    used += chipW(t) + 8;
  }
  if (release) keep.push(release);
  let x = 28;
  let chips = '';
  for (const t of keep.map((t) => t.toUpperCase())) {
    chips += frame(x, 52, chipW(t), 26, 2, P.slot, P.edge) + text(t, x + 10, 60, 2, P.lav);
    x += chipW(t) + 8;
  }
  const lvl = `LEVEL ${String(n).padStart(2, '0')}`;
  const titleX = 28 + textWidth(lvl, 2) + 16;
  const title = sc.title.toUpperCase();
  const ts = [4, 3, 2].find((sz) => titleX + textWidth(title, sz) <= room) ?? 2;
  const body = `${frame(0, 0, W, h, 5, P.panel, P.edge, P.hi)}
${text(lvl, 28, 18, 2, sc.color)}${text(title, titleX, 18 - (ts - 2) * 2, ts, P.white)}
${chips}
${frame(W - pw - 24, 26, pw, 42, 4, '#2a1d5e', P.gold, '#3a2a7a')}<g class="blink">${text(play, W - pw / 2 - 24, 40, 3, P.gold, { anchor: 'middle' })}</g>
<style>.blink{animation:blink 1.4s step-end infinite}@keyframes blink{70%{opacity:.35}}@media (prefers-reduced-motion:reduce){.blink{animation:none}}</style>`;
  return doc(W, h, `Level ${n}: ${sc.title}. ${sc.blurb}`, body);
}

// ------------------------------------------------------------------------------ headings
function headingSvg(title, note) {
  const h = 60;
  const body = `${frame(0, 14, W, 46, 4, P.panel, P.edge)}
${icon('heart', 22, 28, 3, P.red)}${text(title, 52, 31, 3, P.white)}${text(note, W - 24, 33, 2, P.dim, { anchor: 'end' })}`;
  return doc(W, h, `${title}, ${note}`, body);
}

// ----------------------------------------------------------------------------- quest log
function questSvg(calendar) {
  const weeks = calendar.weeks;
  const cell = 11;
  const step = 14;
  const gx = (W - weeks.length * step + 3) / 2;
  const gy = 78;
  const h = gy + 7 * step + 46;
  const counts = weeks.flatMap((w) => w.contributionDays.map((d) => d.contributionCount)).filter((c) => c > 0).sort((a, b) => a - b);
  const q = (p) => counts[Math.floor(p * (counts.length - 1))] ?? 1;
  const cuts = [q(0.25), q(0.5), q(0.75)];
  const level = (c) => (c === 0 ? 0 : c <= cuts[0] ? 1 : c <= cuts[1] ? 2 : c <= cuts[2] ? 3 : 4);
  const heat = ['#1c1540', '#43327a', '#6d45c9', '#9a70f0', '#e0d4ff'];
  const by = heat.map(() => []);
  let months = '';
  let lastMonth = -1;
  weeks.forEach((w, wi) => {
    const first = new Date(w.contributionDays[0].date + 'T00:00:00Z');
    if (first.getUTCMonth() !== lastMonth && first.getUTCDate() <= 7 && wi < weeks.length - 2) {
      lastMonth = first.getUTCMonth();
      months += text(first.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }).toUpperCase(), gx + wi * step, gy - 18, 2, P.dim);
    }
    for (const d of w.contributionDays) {
      const dow = new Date(d.date + 'T00:00:00Z').getUTCDay();
      by[level(d.contributionCount)].push(`M${gx + wi * step} ${gy + dow * step}h${cell}v${cell}h${-cell}z`);
    }
  });
  const cells = by.map((d, i) => (d.length ? `<path fill="${heat[i]}" d="${d.join('')}"/>` : '')).join('');
  const total = calendar.totalContributions.toLocaleString('en-US');
  let legend = '';
  heat.forEach((c, i) => (legend += `<path fill="${c}" d="M${W - 150 + i * 16} ${h - 30}h${cell}v${cell}h${-cell}z"/>`));
  const body = `${frame(0, 0, W, h, 5, P.panel, P.edge, P.hi)}
${text('QUEST LOG', 28, 22, 3, P.white)}${text(`${total} CONTRIBUTIONS IN THE LAST YEAR`, W - 28, 24, 2, P.gold, { anchor: 'end' })}
${months}${cells}
${text('LESS', W - 200, h - 28, 2, P.dim)}${legend}${text('MORE', W - 66, h - 28, 2, P.dim)}`;
  return doc(W, h, `${total} contributions in the last year`, body);
}

// --------------------------------------------------------------------------------- README
function actionUrl(key) {
  const body = 'Press Submit. The mascot on the profile reacts in about a minute.';
  return `https://github.com/${CONFIG.login}/${CONFIG.login}/issues/new?title=${encodeURIComponent(`mascot: ${key}`)}&body=${encodeURIComponent(body)}`;
}

function details(sc, link) {
  const wn = sc.whatsNew;
  if (!wn && !sc.still && !sc.download) return '';
  const parts = [];
  if (wn?.image) parts.push(`<p align="center"><img src="${wn.image}" width="100%" alt="${esc(wn.imageAlt)}"></p>`);
  if (wn)
    parts.push(
      wn.groups.map((g) => `${g.title ? `**${esc(g.title)}**\n\n` : ''}${g.points.map((pt) => `- ${esc(pt)}`).join('\n')}`).join('\n\n'),
    );
  if (sc.still)
    parts.push(`<p align="center"><img src="${sc.still}" width="360" alt="${esc(sc.stillAlt)}"><br><sub>${esc(sc.stillCaption)}</sub></p>`);
  if (sc.download) parts.push(`<p align="center"><a href="${link}/${sc.download.path}"><b>${esc(sc.download.label)}</b></a></p>`);
  return `<details>
<summary><b>${esc(wn?.summary || `More about ${sc.title}`)}</b></summary>
<br>

${parts.join('\n\n')}

</details>
`;
}

function readme(user, v, state) {
  const img = (file, alt, width = '100%') => `<img src="assets/${file}?v=${v[file]}" width="${width}" alt="${esc(alt)}">`;
  const buttons = Object.keys(ACTIONS)
    .map((k) => `  <a href="${actionUrl(k)}">${img(`action-${k}.svg`, `${ACTIONS[k].label} the mascot`, '200')}</a>`)
    .join('\n');
  const levels = (CONFIG.showcases || [])
    .map((sc) => {
      const link = `https://github.com/${CONFIG.login}/${sc.repo}`;
      return `<div align="center">
  <a href="${link}">${img(`level-${sc.slug}.svg`, `${sc.title}: ${sc.blurb}`)}</a>
  <a href="${link}"><img src="${sc.preview}" width="100%" alt="${esc(sc.previewAlt)}"></a>
  <sub>${esc(sc.previewCaption)}</sub>
</div>

${details(sc, link)}`;
    })
    .join('\n<br>\n\n');
  return `<!-- Generated by scripts/generate.mjs. Edit the CONFIG block there, not this file. -->
<div align="center">
  ${img('hero.svg', `${(user.name || user.login).trim()} (@${user.login}). ${CONFIG.tagline}`)}
  ${img('inventory.svg', 'Inventory: the languages and stacks I use')}
</div>

<p align="center"><sub>Say hi to my mascot! Each button opens an issue: press <b>Submit</b> and it reacts on this page in about a minute.</sub></p>
<p align="center">
${buttons}
</p>

<div align="center">
  ${img('heading-levels.svg', 'Select a level')}
</div>

${levels}
<br>

<div align="center">
  ${img('quest-log.svg', `${user.contributionsCollection.contributionCalendar.totalContributions} contributions in the last year`)}
</div>
`;
}

// ----------------------------------------------------------------------------------- main
const [user, allRepos] = await Promise.all([fetchUser(), fetchRepos()]);
const owned = allRepos.filter((r) => r.owner.login === user.login);
const calendar = user.contributionsCollection.contributionCalendar;

// Counting private repositories needs a token that can see them. The default Actions
// token cannot, so the full figures are cached in assets/stats.json whenever a run has
// that access, and reused on public-only runs instead of dropping to public counts.
const out = join(root, 'assets');
await mkdir(out, { recursive: true });
const cachePath = join(out, 'stats.json');
let totals = { repositories: owned.length, ...analyse(allRepos) };
let cached = null;
try {
  cached = JSON.parse(await readFile(cachePath, 'utf8'));
} catch {
  // No cache yet: the figures are whatever this token can see.
}
if (allRepos.some((r) => r.isPrivate)) {
  // A token that sees private repositories gives the exact count. It may still miss stacks or
  // languages (a read-only token can't open other people's repositories or read manifests), so
  // those are merged with the cached ones and never shrink.
  if (cached && Array.isArray(cached.stacks) && Array.isArray(cached.languages)) {
    totals.languages = [...new Set([...cached.languages, ...totals.languages])].sort();
    totals.stacks = [...new Set([...cached.stacks, ...totals.stacks])];
  }
  await writeFile(cachePath, JSON.stringify(totals, null, 2) + '\n');
  console.log(`Private-inclusive token: ${totals.repositories} repositories counted.`);
} else if (cached && cached.repositories >= totals.repositories && Array.isArray(cached.stacks)) {
  totals = cached;
  console.log('Public-only token: reusing the private-inclusive figures cached in assets/stats.json.');
} else {
  console.log('Public-only token and no usable assets/stats.json cache: figures cover public repositories only.');
}

const pouches = inventoryItems(totals);
const langCount = pouches.find(([p]) => p === 'LANGUAGES')?.[1].length ?? 0;
const stackCount = pouches.filter(([p]) => p !== 'LANGUAGES').reduce((n, [, l]) => n + l.length, 0);
const stats = [
  { label: 'REPOS', value: String(totals.repositories), color: P.lav },
  { label: 'CONTRIBUTIONS', value: fmt(calendar.totalContributions).toUpperCase(), color: P.gold },
  { label: 'LANGUAGES', value: String(langCount), color: P.green },
  { label: 'STACKS', value: String(stackCount), color: P.pink },
];
const mascotState = await loadState(join(out, 'mascot.json'));
const shown = derive(mascotState);

const files = {
  'hero.svg': heroSvg(user, stats, shown),
  'inventory.svg': inventorySvg(pouches),
  'heading-levels.svg': headingSvg('SELECT A LEVEL', `${(CONFIG.showcases || []).length} LEVELS`),
  'quest-log.svg': questSvg(calendar),
};
for (const k of Object.keys(ACTIONS)) files[`action-${k}.svg`] = buttonSvg(k, mascotState.counts[k], ACTIONS[k].mood === shown.mood);
(CONFIG.showcases || []).forEach((sc, i) => {
  const release = owned.find((r) => r.name === sc.repo)?.latestRelease?.tagName;
  files[`level-${sc.slug}.svg`] = levelSvg(sc, i + 1, release);
});
// Remove cards that are no longer produced (older layouts, dropped showcases).
for (const name of await readdir(out))
  if (/^(header|contributions|pin-\d+|showcase(-[\w-]+)?|section-[\w-]+|mood-[a-z]+|level-[\w-]+|action-[a-z]+|heading-[\w-]+)\.svg$/.test(name) && !files[name])
    await rm(join(out, name));
const versions = {};
for (const [name, content] of Object.entries(files)) {
  await writeFile(join(out, name), content);
  versions[name] = createHash('sha1').update(content).digest('hex').slice(0, 8);
}
await writeFile(join(root, 'README.md'), readme(user, versions, shown));
const kb = Object.values(files).reduce((n, c) => n + c.length, 0) / 1024;
console.log(
  `Wrote README.md and ${Object.keys(files).length} cards (${kb.toFixed(0)} KB) for @${user.login}: ${totals.repositories} repositories, ` +
    `${langCount} languages, ${stackCount} stacks; mascot ${shown.word.toLowerCase()}.`,
);
