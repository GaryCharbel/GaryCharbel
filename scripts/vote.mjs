// Records one mood vote from the issue that triggered .github/workflows/mood.yml.
// The issue title is visitor input: it is only matched against the fixed mood list, never run.
import { appendFile, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { castVote, loadVotes, parseTitle, saveVotes } from './moods.mjs';

const path = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'mood.json');
const event = JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH, 'utf8'));
const issue = event.issue;
const mood = parseTitle(issue?.title);
const login = issue?.user?.login;
const isBot = issue?.user?.type === 'Bot';

let result = 'invalid';
if (mood && login && !isBot) {
  const votes = await loadVotes(path);
  castVote(votes, login, mood);
  await saveVotes(path, votes);
  result = 'ok';
}
console.log(result === 'ok' ? `Recorded ${login}: ${mood}` : 'Not a valid mood vote; nothing recorded.');
if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `result=${result}\nmood=${mood ?? ''}\n`);
