// Records one mascot action from the issue that triggered .github/workflows/mascot.yml.
// The issue title is visitor input: it is only matched against the fixed action list, never run.
import { appendFile, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ACTIONS, loadState, parseTitle, record, saveState } from './mascot.mjs';

const path = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'mascot.json');
const event = JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH, 'utf8'));
const issue = event.issue;
const action = parseTitle(issue?.title);
const login = issue?.user?.login;
const isBot = issue?.user?.type === 'Bot';

let result = 'invalid';
if (action && login && !isBot) {
  const state = await loadState(path);
  if (record(state, login, action)) {
    await saveState(path, state);
    result = 'ok';
  } else result = 'repeat';
}
console.log(result === 'ok' ? `Recorded ${action}` : `Nothing recorded (${result}).`);
const label = action ? ACTIONS[action].label : '';
if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `result=${result}\naction=${label}\n`);
