// Generates the profile README and its SVG cards from live GitHub data.
// Usage: GH_TOKEN=<token> node scripts/generate.mjs
// No dependencies. Edit the CONFIG block to change the copy, languages or projects.
// Languages and stacks are detected from the repositories themselves (see STACK_RULES).

import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ACTIONS, derive, loadState } from './mascot.mjs';
import { N, P, doc, flipbook, icon, mood, neon, stepped, text, textWidth } from './pixel.mjs';

const CONFIG = {
  login: 'GaryCharbel',
  tagline: 'Full Stack Software Engineer',
  // Languages for the inventory's LANGUAGES pouch, in this order. One shows only when it is
  // detected in my repos; every detected stack is shown (see ITEM for the pouches).
  languages: ['Java', 'TypeScript', 'JavaScript', 'Dart', 'Rust', 'Python', 'Swift', 'C#', 'Luau'],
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
      previewAlt: 'Personal OS tour (development build): Overview, My Day, tasks list and board, calendar, projects, notes, habits, focus, finance, analytics, quick capture and the light theme',
      previewCaption: 'The latest development build on sample data, now with habits, focus, finance and analytics. Open source for Windows, macOS and Linux.',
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
              'Projects with progress, and Markdown notes linked to tasks and projects',
              'In the development build: habits with streaks, a focus timer, money in and out per currency, and analytics',
              'Next: JARVIS, an optional voice assistant',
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
      blurb: 'A pixel Touch Bar row in every app: launcher, Spotify with synced lyrics, Discord, clock.',
      tags: ['Swift', 'AppKit', 'Touch Bar', 'XcodeGen', 'Discord'],
      preview: 'assets/showcase/touchbar-row.webp', // app repo's row-playing, lyrics and lyrics-arabic PNGs, split in two
      previewAlt: 'Three views of the Touch Bar row, each in two parts. First: ESC, app icons, then Spotify with an Arabic title, previous, pause and next, the crowned mascot, volume, battery and the clock. Then the lyrics view with made-up lines, the mascot singing: one in English, one in Arabic mirrored',
      previewCaption: 'Spotify playing, then synced lyrics in English and Arabic (made-up lines). One long row, shown in two parts.',
      whatsNew: {
        summary: "What's new in v0.3.0",
        groups: [
          {
            title: 'v0.3.0',
            points: [
              'Synced lyrics on the whole bar: the mascot sings each line in time with Spotify, with Arabic shown right to left',
              'Lyrics are off by default; when on, the title, artist, album and length go to lrclib.net and nothing is saved to disk',
              'Arabic and other non-Latin titles and artists show in the system font instead of question marks',
              'Larger previous, play/pause and next buttons, each with its own touch area',
              'A battery widget, and the date above the clock\'s seconds',
            ],
          },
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
    {
      slug: 'overlook',
      repo: 'overlook',
      title: 'Overlook',
      color: '#ffb224',
      blurb: 'A read-only Windows dashboard for my Git repositories: branches, pull requests and what blocks them.',
      tags: ['Tauri', 'Rust', 'React', 'TypeScript'],
      preview: 'assets/showcase/overlook-tour.webp', // the app repo's docs/img screenshots as a slideshow, framed
      previewAlt: "Overlook's three screens with sample data: pull requests grouped by what blocks them, repositories with branch and local changes, and branches on this PC, on GitHub or both",
      previewCaption: 'The real app on sample data: pull requests and what blocks them, repositories, and branches.',
      whatsNew: {
        summary: 'What it does',
        groups: [
          {
            points: [
              'Repositories: one line per repository, with the branch, uncommitted changes, conflicts, stashes and ahead/behind its upstream',
              'Pull requests grouped as blocked, not sure yet, ready and drafts, saying in plain words what is in the way (failing checks by name, conflicts, a review it needs)',
              'Branches on this PC, on GitHub or both, merged or not (squash merges too, through their pull request), and which ones reached main',
              'It never changes a repository: every Git and GitHub CLI call goes through a read-only allowlist, and it never touches your token',
              'Unknown never looks fine: old, partial or unreadable data is labelled, never shown as zero',
              'Next: a commit graph with branch names',
            ],
          },
        ],
      },
      download: { label: 'Download for Windows', path: 'releases/latest' },
    },
  ],
  // Locked levels: projects still in planning or early development, shown as compact cards with a
  // padlock, the status and a small pixel scene (art: mascot | chess | mountain | dashboard).
  // Move one to showcases once it has a release and real screenshots.
  upcoming: [
    { slug: 'kinglet', repo: 'kinglet', title: 'Kinglet', status: 'In planning', art: 'mascot', blurb: 'A crowned pixel pet for your browser' },
    { slug: 'chained-together', repo: 'roblox-chained-together', title: 'Chained Together', status: 'In planning', art: 'mountain', blurb: 'Co-op climbing, chained by physics' },
    { slug: 'chess-gpt', repo: 'chess-gpt', title: 'chess-gpt', status: 'In planning', art: 'chess', blurb: 'A transformer that learns chess' },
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
// The contribution graph is read with CONTRIB_TOKEN when set. A fine-grained token only counts
// private contributions in repos it can see, so it undercounts; the workflow's built-in token
// sees the same total as a logged-out visitor on the public profile.
const contribToken = process.env.CONTRIB_TOKEN || token;
if (!token) {
  console.error('Missing GH_TOKEN. Run: GH_TOKEN=$(gh auth token) node scripts/generate.mjs');
  process.exit(1);
}

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = (n) => (n >= 10000 ? `${Math.round(n / 1000)}k` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));

async function gql(query, variables, auth = token) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${auth}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-readme' },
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
    contribToken,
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
        ${blob('pyproject', 'pyproject.toml')} ${blob('manifest', 'manifest.json')}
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
  Roblox: (r) => r.langs.has('Luau') || r.files.has('default.project.json'),
  PyTorch: (r) => /\btorch\b/.test(r.req + r.pyproject),
  'Chrome extension': (r) => /"manifest_version"\s*:\s*3/.test(r.manifest),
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
      pyproject: repo.pyproject?.text ?? '',
      manifest: repo.manifest?.text ?? '',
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
  Luau: { slug: 'luau', pouch: 'LANGUAGES' },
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
  'Chrome extension': { slug: 'googlechrome', pouch: 'TOOLS' },
  Roblox: { slug: 'roblox', pouch: 'GAME DEV' },
  PyTorch: { slug: 'pytorch', pouch: 'AI' },
};
const POUCHES = ['LANGUAGES', 'FRONTEND', 'BACKEND', 'DATA', 'MOBILE / DESKTOP', 'GAME DEV', 'AI', 'TOOLS'];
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
function moodFrames(name) {
  const f = (m, i) => mood(m).frames[i].rect;
  const sheetMs = (m, i, fallback) => mood(m).frames[i].durationMs || fallback;
  if (name === 'happy')
    return [0, 1, 2, 0, 1, 2]
      .map((i) => ({ rect: f('happy', i), ms: 160 }))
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

// Synthwave hero: the mascot against a striped sun on a scrolling neon grid, a glowing name that
// glitches now and then, a holographic HUD and a scanner beam. All motion is CSS and stops with
// reduced motion.
function heroSvg(user, stats, state) {
  const h = 320;
  const hz = 214; // horizon
  const s = 7;
  const mx = 52;
  const my = hz - 15 * s + 6;
  const fb = flipbook('m', moodFrames(state.mood), mx, my, s);
  const sunCx = mx + 15 * s;
  const sunR = 96;
  let cuts = '';
  for (let i = 0; i < 7; i++)
    cuts += `<rect x="${sunCx - sunR}" y="${(hz - 64 + i * 10 + i * i * 0.6).toFixed(1)}" width="${sunR * 2}" height="${(1.5 + i * 0.9).toFixed(1)}" fill="#000"/>`;
  const vx = sunCx + 160;
  let rays = '';
  for (let k = -18; k <= 18; k++) rays += `<line x1="${vx}" y1="${hz}" x2="${vx + k * 70}" y2="${h}"/>`;
  let rows = '';
  for (let i = 0; i < 6; i++) rows += `<rect class="row" style="animation-delay:${(i * 0.5).toFixed(1)}s" x="0" y="${hz}" width="${W}" height="1.6"/>`;
  const stars = [[30, 24], [210, 14], [330, 40], [480, 18], [560, 60], [700, 26], [800, 70], [120, 70], [410, 92], [760, 130], [640, 110]]
    .map(([x, y], i) => `<rect class="tw" style="animation-delay:${(i * 0.41).toFixed(2)}s" x="${x}" y="${y}" width="2" height="2" fill="#fff"/>`)
    .join('');
  const tx = 320;
  const name = (user.name || user.login).trim().toUpperCase();
  const nameScale = textWidth(name, 5) <= W - tx - 24 ? 5 : 4;
  const tagline = CONFIG.tagline.toUpperCase();
  const hudW = Math.max(150, ...stats.map((st) => textWidth(st.label, 2) + 28));
  const bracket = (x, y, w, bh) =>
    `<path fill="none" stroke="${N.cyan}" stroke-width="2" filter="url(#glow)" d="M${x} ${y + 10}V${y}H${x + 10} M${x + w - 10} ${y}H${x + w}V${y + 10} M${x} ${y + bh - 10}V${y + bh}H${x + 10} M${x + w - 10} ${y + bh}H${x + w}V${y + bh - 10}"/>`;
  const hud = stats
    .map((st, i) => {
      const x = tx + (i % 2) * (hudW + 16);
      const y = 150 + Math.floor(i / 2) * 64;
      return `<rect x="${x}" y="${y}" width="${hudW}" height="52" fill="${N.sky}" opacity=".82"/><rect x="${x}" y="${y}" width="${hudW}" height="52" fill="${N.cyan}" opacity=".07"/>${bracket(x, y, hudW, 52)}
${text(st.label, x + 14, y + 10, 2, N.cyanDim)}<g filter="url(#glow)">${text(st.value, x + 14, y + 26, 3, st.color)}</g>`;
    })
    .join('\n');
  let hearts = '';
  for (let i = 0; i < 5; i++) hearts += icon('heart', mx + i * 22, 250, 3, i < state.hearts ? N.mag : '#3a2048');
  // The dark plate behind the mood is as wide as its longest line, whatever the mood says.
  const lastLine = state.last ? `LAST VISITOR: ${state.last}` : 'NO VISITORS YET';
  const moodW = Math.max(116 + textWidth(state.word, 2), textWidth(lastLine, 2)) + 20;
  const style = `<style>
${fb.style}.tw{opacity:.2;animation:tw 2.8s ease-in-out infinite}@keyframes tw{50%{opacity:.9}}
.row{fill:${N.mag};opacity:0;animation:row 3s cubic-bezier(.55,0,1,.45) infinite}
@keyframes row{0%{transform:translateY(0);opacity:0}15%{opacity:.9}100%{transform:translateY(${h - hz}px);opacity:.9}}
.sweep{animation:sweep 5s linear infinite}@keyframes sweep{from{transform:translateY(-60px)}to{transform:translateY(${h}px)}}
.gc,.gm{opacity:0;animation:glitch 4.5s steps(1,end) infinite}.gm{animation-delay:.05s}
@keyframes glitch{0%,88%,100%{opacity:0;transform:none}89%{opacity:.85;transform:translate(-3px,1px)}91%{opacity:.85;transform:translate(3px,-1px)}93%{opacity:0}95%{opacity:.7;transform:translate(-2px,0)}96%{opacity:0}}
.nm{animation:jit 4.5s steps(1,end) infinite}@keyframes jit{0%,88%,100%{transform:none}89%{transform:translate(1px,0)}91%{transform:translate(-1px,0)}93%{transform:none}}
.blink{animation:blink 1.2s step-end infinite}@keyframes blink{50%{opacity:0}}
@media (prefers-reduced-motion:reduce){.tw,.row,.sweep,.gc,.gm,.nm,.blink{animation:none}.sweep{display:none}}
</style>`;
  const body = `<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05021a"/><stop offset=".7" stop-color="#1b0a3d"/><stop offset="1" stop-color="#3a0d4f"/></linearGradient>
<linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${N.gold}"/><stop offset=".55" stop-color="#ff6a7a"/><stop offset="1" stop-color="${N.mag}"/></linearGradient>
<linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0638"/><stop offset="1" stop-color="#07021a"/></linearGradient>
<linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${N.cyan}" stop-opacity="0"/><stop offset=".5" stop-color="${N.cyan}" stop-opacity=".12"/><stop offset="1" stop-color="${N.cyan}" stop-opacity="0"/></linearGradient>
<radialGradient id="halo"><stop offset="0" stop-color="${N.mag}" stop-opacity=".55"/><stop offset="1" stop-color="${N.mag}" stop-opacity="0"/></radialGradient>
<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10"/></filter>
<mask id="sunmask"><rect width="${W}" height="${h}" fill="#fff"/>${cuts}</mask>
<clipPath id="frame"><path d="${stepped(0, 0, W, h, 4)}"/></clipPath>
<clipPath id="ground"><rect x="0" y="${hz}" width="${W}" height="${h - hz}"/></clipPath>
</defs>
${style}${fb.defs}
<g clip-path="url(#frame)">
<rect width="${W}" height="${h}" fill="url(#sky)"/>
${stars}
<circle cx="${sunCx}" cy="${hz - 10}" r="${sunR + 40}" fill="url(#halo)"/>
<circle cx="${sunCx}" cy="${hz - 10}" r="${sunR}" fill="url(#sun)" mask="url(#sunmask)"/>
<rect x="0" y="${hz}" width="${W}" height="${h - hz}" fill="url(#floor)"/>
<g clip-path="url(#ground)" stroke="${N.mag}" stroke-width="1.2" opacity=".55" filter="url(#glow)">${rays}</g>
<g clip-path="url(#ground)" filter="url(#glow)">${rows}</g>
<rect x="0" y="${hz - 1}" width="${W}" height="2" fill="${N.mag}" filter="url(#glow)"/>
<ellipse cx="${sunCx}" cy="${hz + 8}" rx="${12 * s}" ry="6" fill="${N.cyan}" opacity=".35" filter="url(#soft)"/>
${fb.body}
<rect x="${mx - 10}" y="240" width="${moodW}" height="66" fill="${N.sky}" opacity=".62"/>
${hearts}${text(state.word, mx + 116, 252, 2, state.color)}
${text(lastLine, mx, 282, 2, N.dim)}
${text('PLAYER 1', tx, 30, 2, N.cyanDim)}
<g class="gc">${text(name, tx, 48, nameScale, N.cyan)}</g><g class="gm">${text(name, tx, 48, nameScale, N.mag)}</g>
<g class="nm" filter="url(#glow)">${text(name, tx, 48, nameScale, N.white)}</g>
${text(tagline, tx, 92, textWidth(tagline, 3) <= W - tx - 24 ? 3 : 2, N.lav)}
<g class="blink">${text('PRESS START', tx, 116, 2, N.gold)}</g>
${hud}
<rect class="sweep" x="0" y="0" width="${W}" height="60" fill="url(#beam)"/>
</g>
<path fill="none" stroke="${N.cyan}" stroke-width="2" opacity=".85" filter="url(#glow)" d="${stepped(1, 1, W - 2, h - 2, 4)}"/>`;
  return doc(W, h, `${user.name || user.login} (@${user.login}): ${CONFIG.tagline}. ${stats.map((st) => `${st.label.toLowerCase()} ${st.value}`).join(', ')}. The mascot is ${state.word.toLowerCase()}.`, body);
}

// ----------------------------------------------------------------------------- inventory
function inventorySvg(pouches) {
  if (!pouches.length) return doc(W, 60, 'Inventory: empty', `${neon(0, 0, W, 60, 5)}${text('INVENTORY EMPTY', 28, 24, 3, N.dim)}`);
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
      body += neon(x0, y, pw, rowH, 3, { stroke: N.mag, opacity: 0.55, width: 1.5, glow: false });
      body += text(label, x0 + 14, y + 12, 2, N.gold) + text(String(list.length), x0 + pw - 14, y + 12, 2, N.dim, { anchor: 'end' });
      list.forEach(([name, it], k) => {
        const x = x0 + 12 + (k % per) * (slot + gap);
        const sy = y + 32 + Math.floor(k / per) * (slot + gap);
        pos.push([x, sy]);
        body += neon(x, sy, slot, slot, 3, { stroke: N.cyan, fill: '#06021a', opacity: 0.35, width: 1.5, glow: false });
        const logo = it.slug && LOGOS[it.slug];
        if (logo) {
          const sz = 26;
          body += `<path transform="translate(${x + (slot - sz) / 2} ${sy + (slot - sz) / 2}) scale(${sz / 24})" shape-rendering="geometricPrecision" fill="${readable(logo.hex)}" d="${logo.path}"/>`;
        } else {
          body += text(it.label ?? name, x + slot / 2, sy + slot / 2 - 5, 2, it.color ?? N.lav, { anchor: 'middle' });
        }
      });
    });
    y += rowH + 10;
  }
  const h = y + 10;
  const total = pouches.reduce((n, [, l]) => n + l.length, 0);
  const cursor = `<g class="cur" filter="url(#glow)"><path fill="${N.gold}" d="M0 0h12v4H4v8H0z M${slot + 8} 0h-12v4h8v8h4z M0 ${slot + 8}h12v-4H4v-8H0z M${slot + 8} ${slot + 8}h-12v-4h8v-8h4z"/></g>`;
  // The cursor hops from item to item, like browsing a game's item menu.
  const n = pos.length;
  const keys = pos.map(([x, py], i) => `${((i / n) * 100).toFixed(3)}%{transform:translate(${x - 4}px,${py - 4}px)}`).join('');
  const style = `<style>.cur{transform:translate(${pos[0][0] - 4}px,${pos[0][1] - 4}px);animation:cur ${(n * 0.7).toFixed(1)}s step-end infinite}@keyframes cur{${keys}}@media (prefers-reduced-motion:reduce){.cur{animation:none}}</style>`;
  const label = `Inventory, ${total} items. ` + pouches.map(([p, l]) => `${p.toLowerCase()}: ${l.map(([nm]) => nm).join(', ')}`).join('; ') + '.';
  return doc(W, h, label, `${style}
${neon(0, 0, W, h, 5)}
<g filter="url(#glow)">${text('INVENTORY', 28, 22, 3, N.white)}</g>${text(`${total} ITEMS`, W - 28, 24, 2, N.cyanDim, { anchor: 'end' })}
${body}${cursor}`);
}

// ------------------------------------------------------------------------- action buttons
function buttonSvg(key, count, active) {
  const a = ACTIONS[key];
  const w = 200;
  const h = 56;
  const body = `${neon(0, 0, w, h, 4, { stroke: active ? N.mag : N.cyan, opacity: active ? 1 : 0.8 })}
<g${active ? ' filter="url(#glow)"' : ''}>${icon(a.icon, 18, 18, 3, active ? N.mag : N.cyan)}</g>${text(a.label, 48, 20, 3, N.white)}${text(String(count), w - 18, 22, 2, N.dim, { anchor: 'end' })}`;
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
    chips += neon(x, 52, chipW(t), 26, 2, { stroke: N.cyan, opacity: 0.45, width: 1.5, glow: false, fill: '#06021a' }) + text(t, x + 10, 60, 2, N.lav);
    x += chipW(t) + 8;
  }
  const lvl = `LEVEL ${String(n).padStart(2, '0')}`;
  const titleX = 28 + textWidth(lvl, 2) + 16;
  const title = sc.title.toUpperCase();
  const ts = [4, 3, 2].find((sz) => titleX + textWidth(title, sz) <= room) ?? 2;
  const body = `${neon(0, 0, W, h, 5)}
${text(lvl, 28, 18, 2, sc.color)}<g filter="url(#glow)">${text(title, titleX, 18 - (ts - 2) * 2, ts, N.white)}</g>
${chips}
${neon(W - pw - 24, 26, pw, 42, 4, { stroke: N.mag })}<g class="blink" filter="url(#glow)">${text(play, W - pw / 2 - 24, 40, 3, N.gold, { anchor: 'middle' })}</g>
<style>.blink{animation:blink 1.4s step-end infinite}@keyframes blink{70%{opacity:.35}}@media (prefers-reduced-motion:reduce){.blink{animation:none}}</style>`;
  return doc(W, h, `Level ${n}: ${sc.title}. ${sc.blurb}`, body);
}

// ------------------------------------------------------------------------------ headings
function headingSvg(title, note) {
  const h = 60;
  const body = `${neon(0, 14, W, 46, 4)}
<g filter="url(#glow)">${icon('heart', 22, 28, 3, N.mag)}${text(title, 52, 31, 3, N.white)}</g>${text(note, W - 24, 33, 2, N.cyanDim, { anchor: 'end' })}`;
  return doc(W, h, `${title}, ${note}`, body);
}

// ----------------------------------------------------------------------------- quest log
function questSvg(calendar, contributions) {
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
  const heat = ['#150a30', '#3b1466', '#8a1f8f', N.mag, N.cyan];
  const by = heat.map(() => []);
  let months = '';
  let lastMonth = -1;
  weeks.forEach((w, wi) => {
    const first = new Date(w.contributionDays[0].date + 'T00:00:00Z');
    if (first.getUTCMonth() !== lastMonth && first.getUTCDate() <= 7 && wi < weeks.length - 2) {
      lastMonth = first.getUTCMonth();
      months += text(first.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }).toUpperCase(), gx + wi * step, gy - 18, 2, N.dim);
    }
    for (const d of w.contributionDays) {
      const dow = new Date(d.date + 'T00:00:00Z').getUTCDay();
      by[level(d.contributionCount)].push(`M${gx + wi * step} ${gy + dow * step}h${cell}v${cell}h${-cell}z`);
    }
  });
  // The busiest days glow.
  const cells = by.map((d, i) => (d.length ? `<path fill="${heat[i]}"${i >= 3 ? ' filter="url(#glow)"' : ''} d="${d.join('')}"/>` : '')).join('');
  const total = contributions.toLocaleString('en-US');
  let legend = '';
  heat.forEach((c, i) => (legend += `<path fill="${c}" d="M${W - 150 + i * 16} ${h - 30}h${cell}v${cell}h${-cell}z"/>`));
  const body = `${neon(0, 0, W, h, 5)}
<g filter="url(#glow)">${text('QUEST LOG', 28, 22, 3, N.white)}</g>${text(`${total} CONTRIBUTIONS IN THE LAST YEAR`, W - 28, 24, 2, N.gold, { anchor: 'end' })}
${months}${cells}
${text('LESS', W - 200, h - 28, 2, N.dim)}${legend}${text('MORE', W - 66, h - 28, 2, N.dim)}`;
  return doc(W, h, `${total} contributions in the last year`, body);
}


// --------------------------------------------------------------------------- locked levels
// Projects that are still in planning or early development: a compact card with a padlock, the
// status and a small pixel scene drawn here (there are no real screenshots yet). Move an entry to
// CONFIG.showcases once the project has a release and real media.
const LOCK = ['01110', '10001', '10001', '11111', '11011', '11011', '11111'];
const PIECE = {
  pawn: ['00000', '00100', '01110', '00100', '01110', '11111'],
  knight: ['00110', '01111', '11011', '00111', '01110', '11111'],
  king: ['00100', '01110', '00100', '01110', '01110', '11111'],
  queen: ['10101', '11111', '01110', '01110', '01110', '11111'],
};
const bitsPath = (rows, x0, y0, s) => {
  let d = '';
  rows.forEach((row, r) => [...row].forEach((b, c) => { if (b === '1') d += `M${x0 + c * s} ${y0 + r * s}h${s}v${s}h${-s}z`; }));
  return d;
};

function lockedArt(kind, x, y, w, h) {
  if (kind === 'mascot') {
    // A browser window; the mascot strolls along the bottom of the page.
    const s = 3;
    const fb = flipbook('k', moodFrames('idle'), 0, 0, s);
    const tabs = `<rect x="${x}" y="${y}" width="${w}" height="16" fill="#1a1040"/>${[0, 1, 2].map((i) => `<rect x="${x + 8 + i * 9}" y="${y + 6}" width="5" height="5" fill="${[N.mag, N.gold, N.cyan][i]}"/>`).join('')}<rect x="${x + 44}" y="${y + 3}" width="90" height="13" fill="#2a1a5e"/>${text('TWITCH', x + 52, y + 7, 1, N.lav)}`;
    const lines = [0, 1, 2].map((i) => `<rect x="${x + 16}" y="${y + 28 + i * 12}" width="${[220, 160, 190][i]}" height="5" fill="#2a1d5e"/>`).join('');
    return {
      style: `${fb.style}.walk{animation:walk 9s linear infinite}@keyframes walk{0%{transform:translate(${x + 4}px,${y + h - 48}px)}50%{transform:translate(${x + w - 96}px,${y + h - 48}px)}50.01%{transform:translate(${x + w - 96}px,${y + h - 48}px) scaleX(-1) translateX(-90px)}100%{transform:translate(${x + 4}px,${y + h - 48}px) scaleX(-1) translateX(-90px)}}@media (prefers-reduced-motion:reduce){.walk{animation:none;transform:translate(${x + 4}px,${y + h - 48}px)}}`,
      defs: fb.defs,
      body: `${tabs}${lines}<rect x="${x}" y="${y + h - 3}" width="${w}" height="3" fill="${N.mag}" filter="url(#glow)"/><g class="walk">${fb.body}</g>`,
    };
  }
  if (kind === 'chess') {
    // A board mid-opening, and the moves the model reads as plain text.
    const c = 12;
    const bx = x + 14;
    const by = y + (h - 8 * c) / 2;
    let light = '';
    let dark = '';
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) ((r + f) % 2 ? (dark += `M${bx + f * c} ${by + r * c}h${c}v${c}h${-c}z`) : (light += `M${bx + f * c} ${by + r * c}h${c}v${c}h${-c}z`));
    const at = (f, r) => [bx + f * c + 1, by + r * c + 3];
    const white = [['pawn', 4, 4], ['knight', 5, 5], ['king', 4, 7], ['queen', 3, 7]].map(([p, f, r]) => bitsPath(PIECE[p], ...at(f, r), 2)).join('');
    const black = [['pawn', 4, 3], ['knight', 2, 2], ['king', 4, 0], ['queen', 3, 0]].map(([p, f, r]) => bitsPath(PIECE[p], ...at(f, r), 2)).join('');
    const tx = bx + 8 * c + 22;
    const moves = ['1. E4 E5', '2. NF3 NC6', '3. ?'];
    return {
      style: `.cur{animation:blink 1s step-end infinite}@keyframes blink{50%{opacity:0}}.bar{transform-box:fill-box;transform-origin:left;animation:bar 2.4s ease-in-out infinite alternate}@keyframes bar{from{transform:scaleX(.35)}to{transform:scaleX(1)}}@media (prefers-reduced-motion:reduce){.cur,.bar{animation:none}}`,
      defs: '',
      body: `<path fill="#2a1d5e" d="${light}"/><path fill="#15102e" d="${dark}"/><path fill="${N.white}" d="${white}"/><path fill="${N.mag}" d="${black}"/>
${moves.map((m, i) => text(m, tx, y + 18 + i * 18, 2, i === 2 ? N.gold : N.lav)).join('')}<rect class="cur" x="${tx + textWidth('3. ?', 2) + 4}" y="${y + 54}" width="8" height="10" fill="${N.gold}"/>
${['BC4', 'D4', 'NC3'].map((m, i) => `${text(m, tx, y + 68 + i * 12, 1, N.dim)}<rect class="bar" style="animation-delay:${i * 0.4}s" x="${tx + 26}" y="${y + 68 + i * 12}" width="${[90, 60, 40][i]}" height="5" fill="${[N.cyan, N.mag, N.lav][i]}"/>`).join('')}`,
    };
  }
  if (kind === 'mountain') {
    // One continuous mountain, with three climbers chained together on the way up.
    const steps = [];
    const base = y + h;
    const peakX = x + w * 0.58;
    let d = `M${x} ${base}`;
    for (let i = 0; i <= 12; i++) {
      const px = x + (i / 12) * w;
      const height = Math.max(0, 1 - Math.abs(px - peakX) / (w * 0.6)) ** 1.2;
      const py = Math.round(base - 8 - height * (h - 18));
      d += `V${py}H${Math.round(px + w / 12)}`;
      steps.push([px, py]);
    }
    d += `V${base}Z`;
    const climbers = [[0.36, 0], [0.43, 0], [0.5, 0]].map(([fx], i) => {
      const cx = Math.round(x + fx * w);
      const cy = steps.find(([px]) => px >= cx)?.[1] ?? base;
      return [cx, cy - 8, i];
    });
    const chain = climbers.slice(1).map(([cx, cy], i) => `<path d="M${climbers[i][0] + 3} ${climbers[i][1] + 3}L${cx} ${cy + 3}" stroke="${N.gold}" stroke-width="1.5" stroke-dasharray="2 2"/>`).join('');
    const people = climbers.map(([cx, cy, i]) => `<g class="hop" style="animation-delay:${i * 0.25}s"><rect x="${cx}" y="${cy}" width="4" height="4" fill="${[N.cyan, N.mag, N.lav][i]}"/><rect x="${cx}" y="${cy + 4}" width="4" height="4" fill="#f4f0ff"/></g>`).join('');
    return {
      style: `.hop{animation:hop 1.2s steps(2,end) infinite}@keyframes hop{50%{transform:translateY(-2px)}}@media (prefers-reduced-motion:reduce){.hop{animation:none}}`,
      defs: `<linearGradient id="mt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6d2a9e"/><stop offset="1" stop-color="#1a0b3d"/></linearGradient>`,
      body: `<path fill="url(#mt)" d="${d}"/><path fill="#f4f0ff" opacity=".85" d="M${Math.round(peakX - 14)} ${Math.min(...steps.map((s2) => s2[1])) + 0}h28v6h-28z"/>${chain}${people}${text('15+ REGIONS', x + 6, y + 6, 1, N.dim)}`,
    };
  }
  // dashboard: a window with branches and pull request badges
  const rows = [['MAIN', N.cyan, 'MERGED', N.green ?? '#2fd37f'], ['FEAT/LOGIN', N.mag, 'BLOCKED', '#ff2e3a'], ['FIX/CACHE', N.lav, 'REVIEW', N.gold]];
  return {
    style: `.ping{animation:ping 1.6s ease-in-out infinite}@keyframes ping{50%{opacity:.3}}@media (prefers-reduced-motion:reduce){.ping{animation:none}}`,
    defs: '',
    body: `<rect x="${x}" y="${y}" width="58" height="${h}" fill="#140d33"/>${[0, 1, 2, 3].map((i) => `<rect x="${x + 10}" y="${y + 12 + i * 14}" width="${i ? 30 : 38}" height="5" fill="${i ? '#2a1d5e' : N.cyan}"/>`).join('')}
${rows.map(([b, col, st, sc], i) => {
      const ry = y + 14 + i * 30;
      const dots = [0, 1, 2, 3].map((k) => `<rect x="${x + 76 + k * 22}" y="${ry + 4}" width="7" height="7" fill="${col}"/>`).join('');
      return `<rect x="${x + 76}" y="${ry + 7}" width="70" height="1.5" fill="${col}" opacity=".6"/>${dots}${text(b, x + 172, ry + 3, 1, N.white)}<g class="ping"><rect x="${x + w - 74}" y="${ry}" width="64" height="15" fill="${sc}" opacity=".18"/><rect x="${x + w - 74}" y="${ry}" width="64" height="15" fill="none" stroke="${sc}"/></g>${text(st, x + w - 42, ry + 5, 1, sc, { anchor: 'middle' })}`;
    }).join('')}`,
  };
}

function lockedSvg(up, n) {
  const w = 412;
  const h = 214;
  const art = lockedArt(up.art, 16, 44, w - 32, 106);
  const status = up.status.toUpperCase();
  const sw = textWidth(status, 1) + 16;
  const stColor = /DEVELOP/.test(status) ? N.cyan : N.gold;
  const title = up.title.toUpperCase();
  const ts = textWidth(title, 3) <= w - 40 ? 3 : 2;
  const body = `<defs>${art.defs}<clipPath id="art"><rect x="16" y="44" width="${w - 32}" height="106"/></clipPath></defs>
<style>${art.style}</style>
${neon(0, 0, w, h, 4, { opacity: 0.75 })}
${new Array(1).fill(0).map(() => `<path fill="${N.dim}" d="${bitsPath(LOCK, 16, 15, 2)}"/>`).join('')}${text(`LEVEL ${String(n).padStart(2, '0')}`, 32, 17, 2, N.dim)}
<rect x="${w - sw - 16}" y="12" width="${sw}" height="18" fill="${stColor}" opacity=".14"/><rect x="${w - sw - 16}" y="12" width="${sw}" height="18" fill="none" stroke="${stColor}"/>${text(status, w - 16 - sw / 2, 19, 1, stColor, { anchor: 'middle' })}
<rect x="16" y="44" width="${w - 32}" height="106" fill="#08041c"/>
<g clip-path="url(#art)">${art.body}</g>
<rect x="16" y="44" width="${w - 32}" height="106" fill="none" stroke="${N.cyan}" stroke-opacity=".25"/>
<g filter="url(#glow)">${text(title, 18, 162, ts, N.white)}</g>
${text(up.blurb.toUpperCase(), 18, 192, 1, N.lav)}${text('COMING SOON >', w - 18, 192, 1, N.gold, { anchor: 'end' })}`;
  return doc(w, h, `Level ${n}, locked: ${up.title}, ${up.status.toLowerCase()}. ${up.blurb}.`, body);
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

function readme(user, v, state, contributions) {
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
  const up = CONFIG.upcoming || [];
  const cards = up.map((u) => `<a href="https://github.com/${CONFIG.login}/${u.repo}">${img(`locked-${u.slug}.svg`, `${u.title} (${u.status.toLowerCase()}): ${u.blurb}`, '49%')}</a>`);
  const locked = up.length
    ? `
<div align="center">
  ${img('heading-locked.svg', 'Locked levels, coming soon')}
</div>

<p align="center">
${cards.map((c, i) => `  ${c}${i % 2 ? '<br>' : ''}`).join('\n')}
</p>
`
    : '';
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
${locked}

<div align="center">
  ${img('quest-log.svg', `${contributions} contributions in the last year`)}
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
let totals = { repositories: owned.length, contributions: calendar.totalContributions, ...analyse(allRepos) };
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
  // Repos, languages and stacks from the cache; the contribution total from this run's graph.
  totals = { ...cached, contributions: calendar.totalContributions };
  console.log('Public-only token: reusing the private-inclusive figures cached in assets/stats.json.');
} else {
  console.log('Public-only token and no usable assets/stats.json cache: figures cover public repositories only.');
}

// The contribution total is cached too: a visitor run's token can count it differently.
const contributions = totals.contributions ?? calendar.totalContributions;
const pouches = inventoryItems(totals);
const langCount = pouches.find(([p]) => p === 'LANGUAGES')?.[1].length ?? 0;
const stackCount = pouches.filter(([p]) => p !== 'LANGUAGES').reduce((n, [, l]) => n + l.length, 0);
const stats = [
  { label: 'REPOS', value: String(totals.repositories), color: P.lav },
  { label: 'CONTRIBUTIONS', value: fmt(contributions).toUpperCase(), color: P.gold },
  { label: 'LANGUAGES', value: String(langCount), color: P.green },
  { label: 'STACKS', value: String(stackCount), color: P.pink },
];
const mascotState = await loadState(join(out, 'mascot.json'));
const shown = derive(mascotState);

const files = {
  'hero.svg': heroSvg(user, stats, shown),
  'inventory.svg': inventorySvg(pouches),
  'heading-levels.svg': headingSvg('SELECT A LEVEL', `${(CONFIG.showcases || []).length} LEVELS`),
  'quest-log.svg': questSvg(calendar, contributions),
};
for (const k of Object.keys(ACTIONS)) files[`action-${k}.svg`] = buttonSvg(k, mascotState.counts[k], ACTIONS[k].mood === shown.mood);
(CONFIG.showcases || []).forEach((sc, i) => {
  const release = owned.find((r) => r.name === sc.repo)?.latestRelease?.tagName;
  files[`level-${sc.slug}.svg`] = levelSvg(sc, i + 1, release);
});
if ((CONFIG.upcoming || []).length) {
  files['heading-locked.svg'] = headingSvg('LOCKED LEVELS', 'COMING SOON');
  CONFIG.upcoming.forEach((u, i) => (files[`locked-${u.slug}.svg`] = lockedSvg(u, (CONFIG.showcases || []).length + i + 1)));
}
// Remove cards that are no longer produced (older layouts, dropped showcases).
for (const name of await readdir(out))
  if (/^(header|contributions|pin-\d+|showcase(-[\w-]+)?|section-[\w-]+|mood-[a-z]+|level-[\w-]+|locked-[\w-]+|action-[a-z]+|heading-[\w-]+)\.svg$/.test(name) && !files[name])
    await rm(join(out, name));
const versions = {};
for (const [name, content] of Object.entries(files)) {
  await writeFile(join(out, name), content);
  versions[name] = createHash('sha1').update(content).digest('hex').slice(0, 8);
}
await writeFile(join(root, 'README.md'), readme(user, versions, shown, contributions));
const kb = Object.values(files).reduce((n, c) => n + c.length, 0) / 1024;
console.log(
  `Wrote README.md and ${Object.keys(files).length} cards (${kb.toFixed(0)} KB) for @${user.login}: ${totals.repositories} repositories, ` +
    `${langCount} languages, ${stackCount} stacks; mascot ${shown.word.toLowerCase()}.`,
);
