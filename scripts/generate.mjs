// Generates the profile README and its SVG cards from live GitHub data.
// Usage: GH_TOKEN=<token> node scripts/generate.mjs
// No dependencies. Edit the CONFIG block to change copy or pinned repos.
// Languages and stacks are detected from the repositories themselves (see STACK_RULES).

import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MOODS, loadVotes, tally } from './moods.mjs';

const CONFIG = {
  login: 'GaryCharbel',
  tagline: 'Full Stack Software Engineer',
  // Stacks shown as chips under the name, in this order (only those detected in my repos).
  // The Stacks tile still counts all of them.
  featuredStacks: ['Flutter', 'Spring Boot', 'Next.js', 'React', 'Node.js', 'PostgreSQL', 'Supabase', 'Docker'],
  // Repo names to pin, in order. Empty = the 4 most recently pushed public, non-fork repos.
  pinned: [],
  // Public repos never shown as pinned cards.
  hidden: ['BookVoyage', 'shopify-connect'],
  // Used only when a repo has no description on GitHub.
  descriptions: {
    'shopify-connect': 'Minimal scaffold for two-way stock sync between your app and Shopify.',
  },
  // Featured projects, shown in order under the pinned repos. Each one gets the same layout: a
  // title card, the preview with a caption under it, and one fold-out (whatsNew, plus the still
  // and the download link). Media live in assets/showcase and are framed by
  // scripts/frame_media.py. slug names the card file. mood: true adds the visitor colour vote.
  showcases: [
    {
      slug: 'mascot-clock',
      repo: 'rainmeter-widget',
      kicker: 'ON MY DESKTOP',
      title: 'Mascot Clock',
      blurb: 'Pixel Rainmeter clock with media controls, now playing and a cover-tinted visualizer.',
      tags: ['Rainmeter', 'Python', 'WinRT', 'AudioLevel'],
      // The latest release tag (e.g. v1.4.0) is added as the last chip automatically.
      preview: 'assets/showcase/mascot-clock-live.webp', // mascot-clock.gif, framed with --live
      previewAlt: 'Mascot Clock running: pixel clock, Spotify now playing and a live visualizer',
      previewCaption: 'Running on my desktop: the clock, what is playing, and a visualizer tinted from the cover.',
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
      mood: true,
    },
    {
      slug: 'personal-os',
      repo: 'personal-os',
      kicker: 'OPEN SOURCE  ·  DESKTOP APP',
      title: 'Personal OS',
      blurb: 'A local-first desktop command center for tasks, calendar and reminders, in Flutter.',
      tags: ['Flutter', 'Dart', 'SQLite', 'Riverpod'],
      art: 'panes',
      icon: 'panes',
      palette: { shades: ['#1d3a73', '#2f5fb8', '#4d8dff', '#bcd4ff'], g: ['#8fb6ff', '#3d74e0'], accent: '#6ea2ff' },
      preview: 'assets/showcase/personal-os-demo.webp', // the app's README demo, framed at 840 px
      previewAlt: 'Personal OS tour: Overview, My Day, tasks list and board, calendar, reminders, quick capture and the light theme',
      previewCaption: 'The real app on sample data, recorded from its own widget tree with its page transitions.',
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
      kicker: 'ON MY TOUCH BAR  ·  MACOS APP',
      title: 'Touchbar Customizations',
      blurb: 'A pixel Touch Bar row in every app: launcher, Spotify, Discord, volume, clock, mascot.',
      tags: ['Swift', 'AppKit', 'Touch Bar', 'XcodeGen', 'Discord'],
      icon: 'grid',
      // No palette: the violet mood palette matches the app's look.
      preview: 'assets/showcase/touchbar-row.webp', // touchbar-row.gif (the app repo's row-hero.gif), framed
      previewAlt: 'The two ends of the Touch Bar row: ESC and the app launcher with running dots above; volume, Discord in a call (unread dot, mic muted, channel GENERAL), the mascot and a pixel clock with red seconds below',
      previewCaption: 'My real Touch Bar, captured with screencapture -b: the left and right ends of the row.',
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
  stack: `<path d="M12 4l8 4-8 4-8-4z"/><path d="M4 12l8 4 8-4"/><path d="M4 16l8 4 8-4"/>`,
  grid: `<rect x="5" y="5" width="5.5" height="5.5" rx="1.2"/><rect x="13.5" y="5" width="5.5" height="5.5" rx="1.2"/><rect x="5" y="13.5" width="5.5" height="5.5" rx="1.2"/><rect x="13.5" y="13.5" width="5.5" height="5.5" rx="1.2"/>`,
  code: `<path d="M9 8l-4 4 4 4"/><path d="M15 8l4 4-4 4"/>`,
  clock: `<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>`,
  panes: `<rect x="4.5" y="5" width="15" height="14" rx="2.5"/><path d="M9.5 5v14"/><path d="M12.5 9.5h4"/><path d="M12.5 13h4"/>`,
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

function headerSvg(user, stats, stacks, avatar) {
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
  let cy = 142;
  for (const stack of stacks) {
    const w = Math.round(stack.length * 6.7 + 22);
    if (cx + w > W - pad) {
      cx = pad;
      cy += 32;
    }
    chips += `<rect x="${cx}" y="${cy}" width="${w}" height="24" rx="12" fill="${C.card}" stroke="${C.border}"/>
<text x="${cx + w / 2}" y="${cy + 16.5}" font-size="11.5" font-weight="600" fill="${C.muted}" text-anchor="middle">${esc(stack)}</text>\n`;
    cx += w + 8;
  }
  const ty = (stacks.length ? cy + 24 : 118) + 24;
  const gap = 14;
  const tw = (W - pad * 2 - gap * 3) / 4;
  const tiles = stats
    .map((s, i) => {
      const x = pad + i * (tw + gap);
      return `<g class="rise" style="animation-delay:${(0.15 + i * 0.12).toFixed(2)}s"><rect x="${x}" y="${ty}" width="${tw}" height="68" rx="14" fill="${C.card}"/>
${icon(s.icon, x + 14, ty + 14, 40, s.color)}
<text x="${x + 66}" y="${ty + 29}" font-size="12" fill="${C.muted}">${esc(s.label)}</text>
<text x="${x + 66}" y="${ty + 54}" font-size="21" font-weight="700" fill="${C.text}">${esc(fmt(s.value))}</text></g>`;
    })
    .join('\n');
  const name = (user.name || user.login).trim();
  // Generous width of the 14px tagline plus caret: the reveal only needs to end past the text,
  // and the caret is part of the text, so it lands right after the last letter in any font.
  const typeW = Math.round(CONFIG.tagline.length * 8 + 24);
  const typeDur = Math.max(0.8, CONFIG.tagline.length * 0.045).toFixed(2);
  return svg(
    W,
    ty + 68 + 32,
    `${name} (@${user.login}): ${CONFIG.tagline}. Works with ${stacks.join(', ')}. ${stats.map((s) => `${s.label}: ${s.value}`).join(', ')}.`,
    `${picture}
<text x="${tx}" y="68" font-size="30" font-weight="700" fill="${C.text}">${esc(name)}</text>
<text x="${tx}" y="92" font-size="14" font-weight="600" fill="${C.accent}">@${esc(user.login)}</text>
<clipPath id="type"><rect x="${tx - 2}" y="98" height="24" width="0"><animate attributeName="width" from="0" to="${typeW + 4}" begin="0.3s" dur="${typeDur}s" fill="freeze"/></rect></clipPath>
<text x="${tx}" y="115" font-size="14" fill="${C.muted}" clip-path="url(#type)">${esc(CONFIG.tagline)}<tspan class="caret" fill="${C.accent}" font-weight="700"> |</tspan></text>
<style>
.rise{animation:rise .6s cubic-bezier(.2,.8,.2,1) both}
@keyframes rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.caret{animation:blink 1s steps(1,end) infinite}
@keyframes blink{50%{opacity:0}}
@media (prefers-reduced-motion:reduce){.rise,.caret{animation:none}}
</style>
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

// Title card for the featured project, with a pixel equalizer that echoes the widget.
// pal: the colours of the winning mood (scripts/moods.mjs). mood: that mood's tally, or null.
// The equalizer from the Mascot Clock visualizer. Returns where the art starts (x0), the glow
// centre and the markup.
function equalizerArt(pal, w) {
  const levels = [3, 5, 4, 7, 9, 6, 8, 10, 7, 5, 8, 9, 6, 4, 6, 3];
  const block = 6;
  const gap = 3;
  const x0 = w - 24 - levels.length * (block + gap) + gap;
  const base = 114;
  // Each column's upper blocks fade out and back in on a staggered beat, so the bars appear to
  // rise and fall like the real visualizer. The red peak blinks once a second, like the seconds.
  const beats = [0.9, 1.1, 0.8, 1.3, 1, 1.2, 0.85, 1.15];
  let bars = '';
  levels.forEach((n, i) => {
    const keep = Math.max(2, Math.ceil(n * 0.45));
    for (let k = 0; k < n; k++) {
      const shade = pal.shades[Math.min(3, Math.floor((k / 10) * 4))];
      const anim =
        k < keep
          ? ''
          : ` class="eq" style="animation-duration:${beats[i % beats.length]}s;animation-delay:-${((i * 0.17 + (k - keep) * 0.06) % 1).toFixed(2)}s"`;
      bars += `<rect x="${x0 + i * (block + gap)}" y="${base - (k + 1) * (block + gap) + gap}" width="${block}" height="${block}" rx="1" fill="${shade}"${anim}/>`;
    }
  });
  bars += `<rect class="peak" x="${x0 + 7 * (block + gap)}" y="${base - 11 * (block + gap) + gap}" width="${block}" height="${block}" rx="1" fill="#ff3b3b"/>`;
  const style = `<style>
.eq{animation-name:eq;animation-iteration-count:infinite;animation-timing-function:steps(1,end)}
@keyframes eq{0%{opacity:1}40%{opacity:.12}70%{opacity:1}}
.peak{animation:peak 1s steps(1,end) infinite}
@keyframes peak{0%{opacity:1}50%{opacity:.15}}
@media (prefers-reduced-motion:reduce){.eq,.peak{animation:none}}
</style>`;
  return { x0, cx: x0 + (levels.length * (block + gap)) / 2, cy: base - 30, body: style + bars };
}

// A tiny app window: sidebar, a task list whose items tick off one after another, and a month
// grid with today pulsing.
function panesArt(pal, w) {
  const ww = 178;
  const wh = 96;
  const x0 = w - 24 - ww;
  const y0 = 18;
  const nav = [0, 1, 2, 3]
    .map((i) => `<rect x="${x0 + 12}" y="${y0 + 14 + i * 11}" width="${i === 0 ? 22 : 18}" height="4" rx="2" fill="${i === 0 ? pal.accent : C.faint}" opacity="${i === 0 ? 1 : 0.6}"/>`)
    .join('');
  const widths = [58, 70, 48, 64];
  const rows = widths
    .map((bw, i) => {
      const y = y0 + 16 + i * 19;
      const x = x0 + 52;
      const d = `animation-delay:${(i * 0.9).toFixed(1)}s`;
      // With reduced motion the list stands still with the first two tasks done.
      const cls = i < 2 ? 'tick done' : 'tick';
      return `<circle cx="${x + 4}" cy="${y}" r="4" fill="none" stroke="${pal.accent}" stroke-width="1.4"/>
<circle class="${cls}" style="${d}" cx="${x + 4}" cy="${y}" r="4" fill="${pal.accent}"/>
<rect x="${x + 13}" y="${y - 2.5}" width="${bw}" height="5" rx="2.5" fill="${C.muted}" opacity=".55"/>
<rect class="${cls}" style="${d}" x="${x + 13}" y="${y - 0.5}" width="${bw}" height="1" fill="${C.text}"/>`;
    })
    .join('\n');
  let cal = '';
  for (let r = 0; r < 5; r++)
    for (let c = 0; c < 4; c++) {
      const today = r === 2 && c === 1;
      cal += `<rect${today ? ' class="today"' : ''} x="${x0 + 142 + c * 7.5}" y="${y0 + 16 + r * 8}" width="5" height="5" rx="1.2" fill="${today ? pal.accent : C.faint}" opacity="${today ? 1 : 0.45}"/>`;
    }
  const style = `<style>
.tick{opacity:0;animation:tick 5.4s infinite}
@keyframes tick{0%,12%{opacity:0}18%,88%{opacity:1}96%,100%{opacity:0}}
.today{animation:today 1.6s ease-in-out infinite}
@keyframes today{50%{opacity:.35}}
@media (prefers-reduced-motion:reduce){.tick,.today{animation:none}.done{opacity:1}}
</style>`;
  const body = `${style}<rect x="${x0}" y="${y0}" width="${ww}" height="${wh}" rx="11" fill="${C.card}" stroke="${pal.accent}" stroke-opacity=".35"/>
<rect x="${x0 + 6}" y="${y0 + 6}" width="36" height="${wh - 12}" rx="7" fill="#ffffff" opacity=".04"/>
<rect x="${x0 + 136}" y="${y0 + 6}" width="36" height="${wh - 12}" rx="7" fill="#ffffff" opacity=".04"/>
${nav}
${rows}
${cal}`;
  return { x0, cx: x0 + ww / 2, cy: y0 + wh / 2, body };
}

function showcaseSvg(sc, pal, mood, release) {
  const w = W;
  const h = 132;
  const art = sc.art === 'panes' ? panesArt(pal, w) : equalizerArt(pal, w);
  const x0 = art.x0;
  const chipWidth = (t) => Math.round(t.length * 6.9 + 20);
  // The release chip always shows: room for it is kept, and other tags give way first.
  const reserve = release ? chipWidth(release) + 8 : 0;
  let tx = 80;
  const tags = sc.tags.filter((t) => {
    const fits = tx + chipWidth(t) <= x0 - 24 - reserve;
    if (fits) tx += chipWidth(t) + 8;
    return fits;
  });
  if (release) tags.push(release);
  const chips = tags
    .map((t, i) => {
      const cw = Math.round(t.length * 6.9 + 20);
      if (i === 0) tx = 80;
      const chip = `<rect x="${tx}" y="92" width="${cw}" height="22" rx="11" fill="${C.card}" stroke="${C.border}"/>
<text x="${tx + cw / 2}" y="107" font-size="11.5" fill="${C.muted}" text-anchor="middle">${esc(t)}</text>`;
      tx += cw + 8;
      return chip;
    })
    .join('\n');
  return svg(
    w,
    h,
    `${sc.title}: ${sc.blurb}`,
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${pal.g[0]}"/><stop offset="1" stop-color="${pal.g[1]}"/></linearGradient>
<radialGradient id="glow" cx="${art.cx}" cy="${art.cy}" r="120" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${pal.accent}" stop-opacity=".22"/><stop offset="1" stop-color="${pal.accent}" stop-opacity="0"/></radialGradient>
<linearGradient id="edge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${pal.accent}" stop-opacity=".05"/><stop offset=".75" stop-color="${pal.accent}" stop-opacity=".35"/><stop offset="1" stop-color="${pal.accent}" stop-opacity=".7"/></linearGradient></defs>
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="17.5" fill="url(#glow)"/>
<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="18" fill="none" stroke="url(#edge)"/>
${icon(sc.icon || 'clock', 22, 24, 44, 'url(#g)')}
<text x="80" y="36" font-size="11" font-weight="700" letter-spacing="2" fill="${pal.accent}">${esc(sc.kicker)}${mood ? `  ·  MOOD: ${esc(MOODS[mood.current].label.toUpperCase())}` : ''}</text>
<text x="80" y="58" font-size="18" font-weight="650" fill="${C.text}">${esc(sc.title)}</text>
<text x="80" y="79" font-size="12.5" fill="${C.muted}">${esc(wrap(sc.blurb, 88, 1)[0] || '')}</text>
${chips}
${art.body}`,
  );
}

// A vote button for one mood: colour dot, name and vote count. The winning mood is outlined.
function moodChipSvg(key, count, active) {
  const m = MOODS[key];
  const w = 132;
  const h = 36;
  const votes = `${count} vote${count === 1 ? '' : 's'}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Vote ${esc(m.label)}: ${votes}" font-family="${FONT}">
<title>Vote ${esc(m.label)}: ${votes}</title>
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="17" fill="${C.panel}" stroke="${active ? m.accent : C.border}" stroke-width="${active ? 2 : 1}"/>
${active ? `<rect class="pulse" x="1" y="1" width="${w - 2}" height="${h - 2}" rx="17" fill="${m.accent}" fill-opacity=".12" stroke="${m.accent}" stroke-width="2"/>
<style>.pulse{animation:pulse 1.6s ease-in-out infinite}@keyframes pulse{0%,100%{opacity:.15}50%{opacity:1}}@media (prefers-reduced-motion:reduce){.pulse{animation:none}}</style>` : ''}
<rect x="14" y="12" width="12" height="12" rx="2" fill="${m.shades[2]}"/><rect x="14" y="12" width="6" height="6" rx="1" fill="${m.shades[3]}" opacity=".7"/>
<text x="34" y="22.5" font-size="13" font-weight="650" fill="${C.text}">${esc(m.label)}</text>
<text x="${w - 14}" y="22.5" font-size="11.5" fill="${C.muted}" text-anchor="end">${votes}</text>
</svg>
`;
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
      cells += `<rect class="d" style="animation-delay:${(wi * 0.018 + dow * 0.01).toFixed(3)}s" x="${x}" y="${gy + dow * step}" width="${cell}" height="${cell}" rx="3.5" fill="${C.heat[level(day.contributionCount)]}"/>`;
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
    `<style>
.d{animation:pop .45s ease-out both}
@keyframes pop{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:none}}
.d{transform-box:fill-box;transform-origin:center}
@media (prefers-reduced-motion:reduce){.d{animation:none}}
</style>
<text x="${pad + 4}" y="44" font-size="16" font-weight="650" fill="${C.text}">${total} <tspan fill="${C.muted}" font-weight="400">contributions in the last year</tspan></text>
${months}
${cells}
${legend}`,
  );
}

// A section heading between the README's parts: a slim dark bar (readable on GitHub's light and
// dark themes) with an accent mark, the title, a hairline and a note. The transparent space above
// the bar is part of the image, so sections never touch.
function sectionSvg(title, note) {
  const top = 20;
  const bar = 48;
  const y = top + 30;
  const titleW = Math.round(title.length * 9.4);
  const noteW = Math.round(note.length * 6.4);
  const label = `${title}, ${note}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${top + bar}" viewBox="0 0 ${W} ${top + bar}" role="img" aria-label="${esc(label)}" font-family="${FONT}">
<title>${esc(label)}</title>
<rect x="0.5" y="${top + 0.5}" width="${W - 1}" height="${bar - 1}" rx="14" fill="${C.panel}" stroke="${C.border}"/>
<rect x="20" y="${y - 12}" width="4" height="15" rx="2" fill="${C.accent}"/>
<text x="34" y="${y}" font-size="15" font-weight="700" fill="${C.text}">${esc(title)}</text>
<line x1="${34 + titleW + 16}" y1="${y - 5}" x2="${W - 20 - noteW - 16}" y2="${y - 5}" stroke="${C.border}" stroke-width="1"/>
<text x="${W - 20}" y="${y}" font-size="12" fill="${C.faint}" text-anchor="end">${esc(note)}</text>
</svg>
`;
}

function voteUrl(key) {
  const body = 'Press Submit to vote. The card on the profile recolours in about a minute.';
  return `https://github.com/${CONFIG.login}/${CONFIG.login}/issues/new?title=${encodeURIComponent(`mood: ${key}`)}&body=${encodeURIComponent(body)}`;
}

function showcaseBlock(sc, v, mood) {
  const link = `https://github.com/${CONFIG.login}/${sc.repo}`;
  const vote = mood
    ? `
<p align="center"><sub>Pick the clock's mood. Each button opens an issue: press <b>Submit</b> and the card above recolours in about a minute.</sub></p>
<p align="center">
${Object.keys(MOODS)
  .map((k) => `  <a href="${voteUrl(k)}"><img src="assets/mood-${k}.svg?v=${v[`mood-${k}.svg`]}" height="36" alt="Vote ${esc(MOODS[k].label)}"></a>`)
  .join('\n')}
</p>
`
    : '';
  return `
<div align="center">
  <a href="${link}"><img src="assets/showcase-${sc.slug}.svg?v=${v[`showcase-${sc.slug}.svg`]}" width="100%" alt="${esc(sc.title)}: ${esc(sc.blurb)}"></a>
</div>
${vote}
<div align="center">
  <a href="${link}"><img src="${sc.preview}" width="100%" alt="${esc(sc.previewAlt)}"></a>${sc.previewCaption ? `
  <br><sub>${esc(sc.previewCaption)}</sub>` : ''}
</div>
${showcaseDetails(sc, link)}`;
}

// The one fold-out under each showcase: what's new (or what it does), its screenshot, the extra
// still, and the download link, in that order.
function showcaseDetails(sc, link) {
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
  return `
<details>
<summary><b>${esc(wn?.summary || `More about ${sc.title}`)}</b></summary>
<br>

${parts.join('\n\n')}

</details>
`;
}

function readme(user, pins, v, mood) {
  const name = (user.name || user.login).trim();
  // Showcases are separated by a blank line of space so each reads as its own block.
  const showcase = (CONFIG.showcases || []).map((sc) => showcaseBlock(sc, v, sc.mood ? mood : null)).join('\n<br>\n');
  const section = (key, alt) =>
    `<div align="center">\n  <img src="assets/section-${key}.svg?v=${v[`section-${key}.svg`]}" width="100%" alt="${esc(alt)}">\n</div>\n`;
  const cards = pins
    .map((r, i) => `  <a href="${r.url}"><img src="assets/pin-${i + 1}.svg?v=${v[`pin-${i + 1}.svg`]}" width="49%" alt="${esc(r.name)}"></a>`)
    .join('\n');
  return `<!-- Generated by scripts/generate.mjs. Edit the CONFIG block there, not this file. -->
<div align="center">
  <img src="assets/header.svg?v=${v['header.svg']}" width="100%" alt="${esc(name)} (@${esc(user.login)}). ${esc(CONFIG.tagline)}">
</div>

${cards ? `<div align="center">\n${cards}\n</div>\n` : ''}${showcase ? `${section('built', "Things I've built")}${showcase}` : ''}
${section('activity', 'Activity')}
<div align="center">
  <img src="assets/contributions.svg?v=${v['contributions.svg']}" width="100%" alt="${user.contributionsCollection.contributionCalendar.totalContributions} contributions in the last year">
</div>
`;
}

const [user, allRepos] = await Promise.all([fetchUser(), fetchRepos()]);
const owned = allRepos.filter((r) => r.owner.login === user.login);
const candidates = owned.filter((r) => !r.isPrivate && r.name !== user.login && !(CONFIG.showcases || []).some((sc) => sc.repo === r.name) && !(CONFIG.hidden || []).includes(r.name));
const pins = (
  CONFIG.pinned.length
    ? CONFIG.pinned.map((n) => candidates.find((r) => r.name === n)).filter(Boolean)
    : candidates.filter((r) => !r.isFork)
).slice(0, 4);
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

const stats = [
  { label: 'Repositories', value: totals.repositories, icon: 'repo', color: '#8b7cf6' },
  { label: 'Contributions', value: calendar.totalContributions, icon: 'grid', color: '#ec5f9c' },
  { label: 'Languages', value: totals.languages.length, icon: 'code', color: '#38b6e8' },
  { label: 'Stacks', value: totals.stacks.length, icon: 'stack', color: '#34c796' },
];

const chipStacks = (CONFIG.featuredStacks || []).filter((s) => totals.stacks.includes(s));
const showcaseCount = (CONFIG.showcases || []).length;
const files = {
  'header.svg': headerSvg(user, stats, chipStacks.length ? chipStacks : totals.stacks.slice(0, 8), await fetchAvatar(user.avatarUrl)),
  'section-built.svg': sectionSvg("Things I've built", `${showcaseCount} project${showcaseCount === 1 ? '' : 's'}`),
  'section-activity.svg': sectionSvg('Activity', 'last 12 months'),
  'contributions.svg': heatmapSvg(calendar),
};
pins.forEach((r, i) => (files[`pin-${i + 1}.svg`] = pinSvg(r)));
const votes = await loadVotes(join(out, 'mood.json'));
const mood = { ...tally(votes), recent: votes.recent };
for (const sc of CONFIG.showcases || []) {
  const pal = sc.mood ? MOODS[mood.current] : sc.palette || MOODS.violet;
  const release = owned.find((r) => r.name === sc.repo)?.latestRelease?.tagName;
  files[`showcase-${sc.slug}.svg`] = showcaseSvg(sc, pal, sc.mood ? mood : null, release);
}
if ((CONFIG.showcases || []).some((sc) => sc.mood))
  for (const k of Object.keys(MOODS)) files[`mood-${k}.svg`] = moodChipSvg(k, mood.counts[k], k === mood.current);
// Remove generated cards that are no longer produced (unpinned repos, dropped showcases).
for (const name of await readdir(out))
  if (/^(pin-\d+|showcase(-[\w-]+)?|section-[\w-]+|mood-[a-z]+)\.svg$/.test(name) && !files[name]) await rm(join(out, name));
const versions = {};
for (const [name, content] of Object.entries(files)) {
  await writeFile(join(out, name), content);
  versions[name] = createHash('sha1').update(content).digest('hex').slice(0, 8);
}
await writeFile(join(root, 'README.md'), readme(user, pins, versions, mood));
console.log(
  `Wrote README.md and ${Object.keys(files).length} cards for @${user.login}: ${totals.repositories} repositories, ` +
    `${totals.languages.length} languages, ${totals.stacks.length} stacks.`,
);
