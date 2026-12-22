// The profile mascot's state. Visitors press PET, MUSIC or NAP: each button opens an issue titled
// "mascot: <action>", .github/workflows/mascot.yml records it with scripts/mascot-action.mjs, and
// generate.mjs draws the mascot in that mood. The state file keeps a short hash instead of the
// username (the issue itself stays public under the visitor's name); it only serves to stop one
// person repeating the same action within an hour. All visitors together get HOURLY_CAP actions
// an hour, so the repository can't be flooded with commits.
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

export const ACTIONS = {
  pet: { label: 'PET', icon: 'heart', mood: 'happy', word: 'HAPPY', color: '#2fd37f' },
  music: { label: 'MUSIC', icon: 'note', mood: 'music', word: 'VIBING', color: '#e8b23e' },
  nap: { label: 'NAP', icon: 'zz', mood: 'sleep', word: 'SLEEPY', color: '#b7a3ff' },
};
const IDLE = { mood: 'idle', word: 'CHILLING', color: '#b7a3ff' };
const KEEP = 200; // recent events kept
export const HOURLY_CAP = 30; // actions per hour from everyone together
const HOUR = 3600e3;
const DAY = 24 * HOUR;

const empty = () => ({ counts: Object.fromEntries(Object.keys(ACTIONS).map((k) => [k, 0])), events: [] });

export async function loadState(path) {
  try {
    const d = JSON.parse(await readFile(path, 'utf8'));
    const s = empty();
    for (const k of Object.keys(ACTIONS)) s.counts[k] = Number(d.counts?.[k]) || 0;
    s.events = Array.isArray(d.events) ? d.events.filter((e) => ACTIONS[e.a] && e.t) : [];
    return s;
  } catch {
    return empty();
  }
}

export const saveState = (path, s) => writeFile(path, JSON.stringify(s, null, 1) + '\n');

const hash = (login) => createHash('sha256').update(String(login).toLowerCase()).digest('hex').slice(0, 10);

// Records an action and returns 'ok'. Changes nothing and returns 'invalid' for an unknown action,
// 'repeat' when the same person did the same action in the last hour, or 'busy' when everyone
// together already did HOURLY_CAP actions in the last hour.
export function record(s, login, action, now = Date.now()) {
  if (!ACTIONS[action]) return 'invalid';
  const recent = s.events.filter((e) => now - Date.parse(e.t) < HOUR);
  if (recent.length >= HOURLY_CAP) return 'busy';
  const who = hash(login);
  if (recent.some((e) => e.who === who && e.a === action)) return 'repeat';
  s.counts[action]++;
  s.events = [{ a: action, t: new Date(now).toISOString(), who }, ...s.events].slice(0, KEEP);
  return 'ok';
}

// What the profile shows: the mood of the last action in the last day (otherwise chilling), and
// one to five hearts for how much attention the mascot got this week.
export function derive(s, now = Date.now()) {
  const last = s.events[0];
  const fresh = last && now - Date.parse(last.t) < DAY;
  const week = s.events.filter((e) => now - Date.parse(e.t) < 7 * DAY).length;
  const hearts = Math.max(1, Math.min(5, 2 + Math.floor(week / 3)));
  const shown = fresh ? ACTIONS[last.a] : IDLE;
  return { mood: shown.mood, word: shown.word, color: shown.color, hearts, last: last ? ACTIONS[last.a].label : null };
}

// "mascot: pet" -> "pet". Anything else is null.
export function parseTitle(title) {
  const m = /^\s*mascot\s*:\s*([a-z]+)\s*$/i.exec(String(title ?? ''));
  const key = m?.[1].toLowerCase();
  return key && ACTIONS[key] ? key : null;
}
