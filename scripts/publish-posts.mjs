import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { recordPublicationDates } from './publication-dates.mjs';

const { before, after, repository } = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
if (![before, after].every(sha => typeof sha === 'string' && /^[a-f0-9]{40}$/.test(sha))
    || !Number.isSafeInteger(repository?.pushed_at)) {
  throw new Error('Expected GitHub push revisions and a Unix push timestamp');
}

// Compare the whole main update, including all commits in a merge or direct push.
const changes = execFileSync('git', [
  'diff', '--name-status', '-z', '--find-renames', '--diff-filter=AR',
  '--relative=src/content/blog', before, after, '--', 'src/content/blog/',
], { encoding: 'utf8' });

const path = 'src/data/pubDate.json';
const dates = JSON.parse(readFileSync(path, 'utf8'));
const updated = recordPublicationDates(dates, changes, new Date(repository.pushed_at * 1000));
writeFileSync(path, JSON.stringify(updated, null, 2) + '\n');
