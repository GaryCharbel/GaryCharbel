// Visitor mood vote for a showcase card. Visitors open a pre-filled issue titled "mood: <key>",
// .github/workflows/mood.yml records it with scripts/vote.mjs, and generate.mjs recolours the card.
import { readFile, writeFile } from 'node:fs/promises';

// shades: equalizer blocks from the bottom row up. g: icon gradient. accent: kicker text.
export const MOODS = {
  violet: { label: 'Violet', shades: ['#43327a', '#6d45c9', '#9a70f0', '#d4bfff'], g: ['#b79cff', '#7c4ddb'], accent: '#a78bfa' },
  red: { label: 'Red', shades: ['#5a1f2a', '#a3283c', '#e5484d', '#ffb3b8'], g: ['#ff8a8f', '#c9263a'], accent: '#ff6b72' },
  cyan: { label: 'Cyan', shades: ['#123f4f', '#14758f', '#22b8d6', '#a5f0ff'], g: ['#7ee3f5', '#1690b0'], accent: '#38c8e8' },
  gold: { label: 'Gold', shades: ['#4a3810', '#94690f', '#e0a526', '#ffe29a'], g: ['#ffd27a', '#c98a12'], accent: '#f2b632' },
};
export const DEFAULT_MOOD = 'violet';
const RECENT = 3;

const empty = () => ({ voters: {}, recent: [] });

export async function loadVotes(path) {
  try {
    const data = JSON.parse(await readFile(path, 'utf8'));
    return { voters: data.voters ?? {}, recent: Array.isArray(data.recent) ? data.recent : [] };
  } catch {
    return empty();
  }
}

export const saveVotes = (path, votes) => writeFile(path, JSON.stringify(votes, null, 2) + '\n');

// One vote per GitHub account; voting again moves that vote.
export function castVote(votes, login, mood) {
  if (!MOODS[mood]) return false;
  votes.voters[login] = mood;
  votes.recent = [login, ...votes.recent.filter((l) => l !== login)].slice(0, RECENT);
  return true;
}

// Counts per mood, and the leader: most votes, ties going to the mood voted most recently.
export function tally(votes) {
  const counts = Object.fromEntries(Object.keys(MOODS).map((k) => [k, 0]));
  for (const m of Object.values(votes.voters)) if (m in counts) counts[m]++;
  const best = Math.max(...Object.values(counts));
  let current = DEFAULT_MOOD;
  if (best > 0) {
    const tied = Object.keys(counts).filter((k) => counts[k] === best);
    current = votes.recent.map((l) => votes.voters[l]).find((m) => tied.includes(m)) ?? tied[0];
  }
  return { counts, current, total: Object.values(counts).reduce((a, b) => a + b, 0) };
}

// Parses an issue title such as "mood: Red". Returns the mood key or null.
export function parseTitle(title) {
  const m = /^\s*mood\s*:\s*([a-z]+)\s*$/i.exec(String(title ?? ''));
  const key = m?.[1].toLowerCase();
  return key && MOODS[key] ? key : null;
}
