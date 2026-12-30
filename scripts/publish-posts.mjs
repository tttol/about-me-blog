import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { recordPublicationDates } from './publication-dates.mjs';

const path = 'src/data/pubDate.json';
const dates = JSON.parse(readFileSync(path, 'utf8'));
const blog = 'src/content/blog';
const history = ['--first-parent', '--find-renames', '--diff-filter=AR'];

// The original registry covers earlier history, including posts since removed.
const baseline = execFileSync('git', [
  'log', '--first-parent', '--diff-filter=A', '-1', '--format=%H', '--', path,
], { encoding: 'utf8' }).trim();
if (!baseline) throw new Error('Publication dates require the full Git history');

// Replay the mainline so a merged post gets the merge time, even on later builds.
const revisions = execFileSync('git', [
  'log', ...history, '--reverse', '--format=%H %ct', `${baseline}..HEAD`, '--', blog,
], { encoding: 'utf8' }).trim().split('\n').filter(Boolean);

const updated = revisions.reduce((registry, revision) => {
  const [sha, seconds] = revision.split(' ');
  const changes = execFileSync('git', [
    'show', ...history, '--format=', '--name-status', '-z', `--relative=${blog}`, sha, '--', blog,
  ], { encoding: 'utf8' });
  return recordPublicationDates(registry, changes, new Date(Number(seconds) * 1000));
}, dates);

writeFileSync(path, JSON.stringify(updated, null, 2) + '\n');
