import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PHONE, SPLIT, THEMES, W, headingCard, heroCard, measure, paragraphCard, progressCard, projectDownload, projectHead, stackCard } from './design.mjs';

const t = THEMES.dark;
const project = { title: 'Overlook', release: 'v0.4.0', blurb: 'A read-only Windows dashboard for my Git repositories: branches, pull requests and what blocks them.', tags: ['Tauri', 'Rust'], download: { path: 'releases/latest' } };
const size = (svg) => svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/).slice(1).map(Number);

test('measure grows with the text and with letter spacing', () => {
  assert.equal(measure('', 'sans', 15), 0);
  assert.ok(measure('Gary', 'display', 50) > measure('Gar', 'display', 50));
  assert.ok(measure('ABC', 'mono', 11, 0.1) > measure('ABC', 'mono', 11));
});

test('every card is well formed, labelled, and free of NaN', () => {
  const cards = [
    heroCard({ name: 'Gary Charbel', role: 'Software engineer · Lebanon', handle: '@GaryCharbel', line: 'I build software.' }, t),
    paragraphCard('Apps I build in my own time.', t),
    headingCard('01', 'Projects', t),
    projectHead(project, t),
    projectDownload(project, t),
    progressCard({ title: 'Kinglet', blurb: 'A crowned pixel pet' }, t),
    stackCard([['Languages', [['C#', { label: 'C#' }]]]], {}, t),
  ];
  for (const svg of cards) {
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    assert.match(svg, /aria-label="[^"]+"/);
    assert.doesNotMatch(svg, /NaN|undefined/);
    // every glyph used is defined in the card
    for (const [, id] of svg.matchAll(/href="#([^"]+)"/g)) assert.ok(svg.includes(`id="${id}"`), id);
  }
});

test('a project header and its download cell line up as one row', () => {
  const [lw, lh] = size(projectHead(project, t));
  const [rw, rh] = size(projectDownload(project, t));
  assert.equal(lh, rh);
  assert.equal(lw + rw, W);
  assert.equal(lw, Math.round(W * SPLIT));
});

test('long descriptions wrap instead of overflowing the column', () => {
  const long = { ...project, blurb: 'word '.repeat(60).trim() };
  const [, h1] = size(projectHead(project, t));
  const [, h2] = size(projectHead(long, t));
  assert.ok(h2 > h1);
});

test('the contributions card draws one square per day and labels the total', async () => {
  const { contributionsCard } = await import('./design.mjs');
  const days = (n, start) => Array.from({ length: n }, (_, i) => ({ date: new Date(Date.UTC(2026, 0, start + i)).toISOString().slice(0, 10), contributionCount: i % 3 }));
  const weeks = [{ contributionDays: days(7, 4) }, { contributionDays: days(7, 11) }];
  const svg = contributionsCard(1234, weeks, t);
  assert.equal((svg.match(/<rect /g) || []).length, 14 + 5); // the days and the legend
  assert.match(svg, /aria-label="1,234 contributions in the last 12 months"/);
  assert.doesNotMatch(svg, /NaN|undefined/);
});

test('an animated element never carries the glyph scale itself', () => {
  const svg = heroCard({ name: 'Gary Charbel', role: 'Engineer', handle: '@x', line: 'Hi.' }, t);
  // the scale must sit on an inner group, or the animation's transform would replace it
  assert.doesNotMatch(svg, /class="r"[^>]*transform=/);
});

test('text is visible even where animations never run', () => {
  const svg = heroCard({ name: 'Gary Charbel', role: 'Engineer', handle: '@x', line: 'Hi.' }, t);
  // no rule may hide an element outside an animation's own keyframes
  const css = svg.match(/<style>([\s\S]*?)<\/style>/)[1].replace(/@keyframes[^{]+\{(?:[^{}]*\{[^}]*\})*[^}]*\}/g, '');
  assert.doesNotMatch(css, /opacity:0(?![.\d])/);
  assert.doesNotMatch(css, /scaleX\(0\)/);
});

test('phone cards are narrow and nothing runs past their edge', () => {
  const p = { ...t, w: PHONE };
  const cards = [
    heroCard({ name: 'Gary Charbel', role: 'Software engineer · Lebanon', handle: '@GaryCharbel', line: 'I build software from the first sketch to production.' }, p),
    projectHead({ ...project, tags: ['Swift', 'AppKit', 'Touch Bar', 'XcodeGen', 'Discord'] }, p),
    progressCard({ title: 'Chained Together', blurb: 'Co-op climbing, chained by physics' }, p),
    stackCard([['Languages', Array.from({ length: 9 }, (_, i) => [`L${i}`, { label: 'C#' }])]], {}, p),
  ];
  for (const svg of cards) {
    const [w] = size(svg);
    assert.ok(w <= PHONE, `${w}`);
    for (const [, x] of svg.matchAll(/<use href="#[^"]+" x="(-?\d+)"/g)) assert.ok(Number(x) > -1, x);
  }
});
