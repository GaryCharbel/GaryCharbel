// Generates the profile README and its cards (one continuous page, see design.mjs) from live GitHub data.
// Usage: GH_TOKEN=<token> node scripts/generate.mjs
// No dependencies. Edit the CONFIG block to change the copy, languages or projects.
// Languages and stacks are detected from the repositories themselves (see STACK_RULES).

import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PHONE, SPLIT, THEMES, contributionsCard, headingCard, heroCard, paragraphCard, progressCard, projectDownload, projectHead, stackCard } from './design.mjs';

const CONFIG = {
  login: 'GaryCharbel',
  tagline: 'Full Stack Software Engineer',
  // The header card.
  hero: { name: 'Gary Charbel', role: 'Software engineer · Lebanon', handle: '@GaryCharbel', line: 'I build software from the first sketch to production.' },
  // The paragraph under the header.
  intro: 'Apps I build in my own time, all open source, each with a short recording of the real thing.',
  // Languages for the inventory's LANGUAGES pouch, in this order. One shows only when it is
  // detected in my repos; every detected stack is shown (see ITEM for the pouches).
  languages: ['Java', 'TypeScript', 'JavaScript', 'Dart', 'Rust', 'Python', 'Swift', 'C#', 'Luau'],
  // The stack card, as in the design: three groups, in this order (names from ITEM below).
  stack: [
    ['Languages', ['Java', 'TypeScript', 'JavaScript', 'Dart', 'Rust', 'Python', 'Swift', 'C#', 'Luau']],
    ['Frameworks', ['React', 'Next.js', 'SvelteKit', 'Node.js', '.NET', 'Spring Boot', 'Flutter', 'Tauri']],
    ['Data & tools', ['PostgreSQL', 'Supabase', 'Firebase', 'MySQL', 'Docker', 'Shopify', 'Roblox']],
  ],
  // Projects, in order: a header row (title, latest release, description, tags, Download) and the
  // recording in a thin frame (assets/showcase, see scripts/frame_media.py). slug names the cards.
  showcases: [
    {
      slug: 'mascot-clock',
      more: { label: "What's new", path: 'releases' }, // second link after the download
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
      more: { label: "What it does", path: '#readme' }, // second link after the download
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
      more: { label: "What's new", path: 'releases' }, // second link after the download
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
      more: { label: "What it does", path: '#readme' }, // second link after the download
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
  // In progress: one line each (name and description) under the projects.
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
// Detected languages and stacks, grouped (the counts in the log come from here).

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


// The inventory: every item with its pouch. The HUD counts come from here, so they always match.
function inventoryItems(totals) {
  const langs = CONFIG.languages.filter((l) => totals.languages.includes(l) && ITEM[l]);
  const stacks = totals.stacks.map((s) => [s, ITEM[s] ?? { label: s.slice(0, 3).toUpperCase(), pouch: 'TOOLS' }]);
  const items = [...langs.map((l) => [l, ITEM[l]]), ...stacks];
  return POUCHES.map((p) => [p, items.filter(([, it]) => it.pouch === p)]).filter(([, list]) => list.length);
}


// --------------------------------------------------------------------------------- README
function readme(v) {
  // Four versions per card: phone (screens up to 600 px) and full width, each dark and light.
  const src = (name) => `assets/${name}?v=${v[name]}`;
  const pic = (base, alt, width = '100%') =>
    `<picture><source media="(prefers-color-scheme: dark) and (max-width: 600px)" srcset="${src(`${base}-dark-phone.svg`)}"><source media="(max-width: 600px)" srcset="${src(`${base}-light-phone.svg`)}"><source media="(prefers-color-scheme: dark)" srcset="${src(`${base}-dark.svg`)}"><img src="${src(`${base}-light.svg`)}" width="${width}" alt="${esc(alt)}"></picture>`;
  const projects = (CONFIG.showcases || [])
    .map((sc) => {
      const link = `https://github.com/${CONFIG.login}/${sc.repo}`;
      const dl = sc.download ? `${link}/${sc.download.path}` : link;
      const left = (SPLIT * 100 - 0.1).toFixed(1);
      const right = ((1 - SPLIT) * 100).toFixed(1);
      return `<p><a href="${link}">${pic(`head-${sc.slug}`, `${sc.title}: ${sc.blurb}`, `${left}%`)}</a><a href="${dl}">${pic(`download-${sc.slug}`, `Download ${sc.title}`, `${right}%`)}</a></p>

<p align="center"><a href="${link}"><img src="${sc.preview}" width="85%" alt="${esc(sc.previewAlt)}"></a></p>`;
    })
    .join('\n\n');
  const upcoming = (CONFIG.upcoming || [])
    .map((u) => `<a href="https://github.com/${CONFIG.login}/${u.repo}">${pic(`progress-${u.slug}`, `${u.title}: ${u.blurb}`)}</a>`)
    .join('<br>\n');
  return `<!-- Generated by scripts/generate.mjs. Edit the CONFIG block there, not this file. -->

${pic('hero', `${CONFIG.hero.name} (${CONFIG.hero.handle}). ${CONFIG.hero.role}. ${CONFIG.hero.line}`)}

${pic('intro', CONFIG.intro)}

${pic('heading-projects', 'Projects')}

${projects}
${upcoming ? `\n${pic('heading-progress', 'In progress')}\n\n<p>\n${upcoming}\n</p>\n` : ''}
${pic('heading-contributions', 'Contributions')}

${pic('contributions', 'Contributions in the last 12 months')}

${pic('heading-stack', 'Stack')}

${pic('stack', `Stack. ${CONFIG.stack.map(([g, l]) => `${g}: ${l.map((n) => (n === 'SvelteKit' ? 'Svelte' : n)).join(', ')}`).join('. ')}.`)}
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

const pouches = inventoryItems(totals);
const langCount = pouches.find(([p]) => p === 'LANGUAGES')?.[1].length ?? 0;
const stackCount = pouches.filter(([p]) => p !== 'LANGUAGES').reduce((n, [, l]) => n + l.length, 0);
const releases = Object.fromEntries(owned.filter((r) => r.latestRelease).map((r) => [r.name, r.latestRelease.tagName]));
const logos = JSON.parse(await readFile(new URL('./data/stack-icons.json', import.meta.url), 'utf8'));
const stackGroups = CONFIG.stack.map(([g, names]) => [g, names.map((n) => [n === 'SvelteKit' ? 'Svelte' : n, ITEM[n] ?? { label: n }])]);
const sections = [['projects', 'Projects'], ...((CONFIG.upcoming || []).length ? [['progress', 'In progress']] : []), ['contributions', 'Contributions'], ['stack', 'Stack']].map(([key, title], i) => [key, String(i + 1).padStart(2, '0'), title]);
const files = {};
for (const [name, theme] of Object.entries(THEMES))
  for (const [tn, t] of [[name, theme], [`${name}-phone`, { ...theme, w: PHONE }]]) {
  files[`hero-${tn}.svg`] = heroCard(CONFIG.hero, t);
  files[`intro-${tn}.svg`] = paragraphCard(CONFIG.intro, t);
  for (const [key, n, title] of sections) files[`heading-${key}-${tn}.svg`] = headingCard(n, title, t);
  for (const sc of CONFIG.showcases || []) {
    const p = { ...sc, release: releases[sc.repo] };
    files[`head-${sc.slug}-${tn}.svg`] = projectHead(p, t);
    files[`download-${sc.slug}-${tn}.svg`] = projectDownload(p, t);
  }
  for (const u of CONFIG.upcoming || []) files[`progress-${u.slug}-${tn}.svg`] = progressCard(u, t);
  files[`stack-${tn}.svg`] = stackCard(stackGroups, logos, t);
  files[`contributions-${tn}.svg`] = contributionsCard(calendar.totalContributions, calendar.weeks, t, name);
}
// Remove cards that are no longer produced (earlier layouts, dropped projects).
for (const name of await readdir(out))
  if (name.endsWith('.svg') && !files[name]) await rm(join(out, name));
const versions = {};
for (const [name, content] of Object.entries(files)) {
  await writeFile(join(out, name), content);
  versions[name] = createHash('sha1').update(content).digest('hex').slice(0, 8);
}
await writeFile(join(root, 'README.md'), readme(versions));
const kb = Object.values(files).reduce((n, c) => n + c.length, 0) / 1024;
console.log(
  `Wrote README.md and ${Object.keys(files).length} cards (${kb.toFixed(0)} KB) for @${user.login}: ${totals.repositories} repositories, ` +
    `${langCount} languages, ${stackCount} stacks.`,
);
