// Run: node --test 'scripts/*.test.mjs'
import assert from 'node:assert/strict';
import test from 'node:test';
import { HOURLY_CAP, derive, parseTitle, record } from './mascot.mjs';

test('mascot actions: parsing, repeats, privacy, mood and hearts', () => {
  const s = {   counts: { pet: 0, music: 0, nap: 0 }, events: [] };
  const t0 = Date.parse('2026-12-22T10:00:00Z');
  assert.equal(parseTitle('mascot: pet'), 'pet');
  assert.equal(parseTitle('  Mascot :  MUSIC '), 'music');
  assert.equal(parseTitle('mascot: pet; rm -rf /'), null);
  assert.equal(parseTitle('mood: red'), null);
  assert.deepEqual(derive(s, t0), { mood: 'idle', word: 'CHILLING', color: '#b7a3ff', hearts: 2, last: null });
  assert.equal(record(s, 'Alice', 'pet', t0), 'ok');
  assert.equal(record(s, 'alice', 'pet', t0 + 30 * 60e3), 'repeat', 'same person, same action within an hour');
  assert.equal(record(s, 'alice', 'music', t0 + 30 * 60e3), 'ok', 'another action is fine');
  assert.equal(record(s, 'alice', 'pet', t0 + 61 * 60e3), 'ok', 'after an hour it counts again');
  assert.equal(record(s, 'bob', 'dance', t0), 'invalid');
  assert.deepEqual(s.counts, { pet: 2, music: 1, nap: 0 });
  assert.equal(JSON.stringify(s).includes('alice'), false, 'no usernames stored');
  let d = derive(s, t0 + 2 * 3600e3);
  assert.equal(d.mood, 'happy'); assert.equal(d.last, 'PET');
  assert.equal(derive(s, t0 + 26 * 3600e3).mood, 'idle', 'mood fades after a day');
  for (let i = 0; i < 12; i++) record(s, 'u' + i, 'nap', t0 + 3 * 3600e3);
  d = derive(s, t0 + 4 * 3600e3);
  assert.equal(d.mood, 'sleep'); assert.equal(d.hearts, 5);
  assert.equal(derive(s, t0 + 9 * 24 * 3600e3).hearts, 2, 'hearts drop back after a quiet week');
});

test('everyone together is capped per hour', () => {
  const s = { counts: { pet: 0, music: 0, nap: 0 }, events: [] };
  const t0 = Date.parse('2026-12-22T10:00:00Z');
  for (let i = 0; i < HOURLY_CAP; i++) assert.equal(record(s, 'v' + i, 'pet', t0 + i * 1000), 'ok');
  assert.equal(record(s, 'late', 'music', t0 + 60e3), 'busy');
  assert.equal(s.counts.pet, HOURLY_CAP);
  assert.equal(record(s, 'late', 'music', t0 + 61 * 60e3), 'ok', 'room again after an hour');
});
