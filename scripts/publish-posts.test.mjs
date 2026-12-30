import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { recordPublicationDates } from './publication-dates.mjs';

const firstDate = '2024-12-26T16:21:00+09:00';
const pushedDate = '2027-01-01T00:05:00+09:00';

test('a later build recovers the merge date without pushing or changing registered dates', t => {
  // GIVEN
  const cwd = mkdtempSync(join(tmpdir(), 'publish-posts-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', [
    '-c', 'user.name=Test', '-c', 'user.email=test@example.org', '-c', 'commit.gpgsign=false', ...args,
  ], { cwd, encoding: 'utf8' });
  const path = join(cwd, 'src/data/pubDate.json');
  const blog = join(cwd, 'src/content/blog');
  mkdirSync(join(cwd, 'src/data'), { recursive: true });
  mkdirSync(blog, { recursive: true });
  git('init', '-b', 'main');
  writeFileSync(path, JSON.stringify({ original: firstDate }));
  writeFileSync(join(blog, 'original.mdx'), 'Original');
  git('add', '.');
  git('commit', '-m', 'Initial registry');
  git('switch', '-q', '-c', 'draft');
  writeFileSync(join(blog, 'recap.mdx'), 'Recap');
  git('add', '.');
  git('commit', '-m', 'Draft recap');
  git('switch', '-q', 'main');
  execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.org',
    'merge', '--no-ff', '--no-gpg-sign', '-m', 'Publish recap', 'draft'], {
    cwd, env: { ...process.env, GIT_COMMITTER_DATE: '2026-12-31T15:05:00Z' },
  });
  git('commit', '--allow-empty', '-m', 'Fix workflow');
  const expected = { original: firstDate, recap: pushedDate };

  // WHEN
  execFileSync(process.execPath, [join(import.meta.dirname, 'publish-posts.mjs')], { cwd });

  // THEN
  assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')), expected);
});

for (const scenario of [
  {
    name: 'assigns one JST timestamp to all posts added by a push',
    changes: ['A', '記事.mdx', 'A', 'nested/my post.mdx', 'A', 'photo.png'],
    expected: { original: firstDate, '記事': pushedDate, 'nested/my post': pushedDate },
  },
  {
    name: 'preserves the original date on a detected rename',
    changes: ['R098', 'original.mdx', 'new-name.mdx'],
    expected: { 'new-name': firstDate },
  },
  {
    name: 'preserves existing dates when replaying a push',
    changes: ['A', 'original.mdx'],
    expected: { original: firstDate },
  },
  {
    name: 'keeps the registry unchanged when no posts were added',
    changes: [],
    expected: { original: firstDate },
  },
]) {
  test(scenario.name, () => {
    // GIVEN
    const dates = Object.freeze({ original: firstDate });
    const changes = [...scenario.changes, ''].join('\0');
    const pushedAt = new Date('2026-12-31T15:05:00Z');
    const expected = scenario.expected;

    // WHEN
    const actual = recordPublicationDates(dates, changes, pushedAt);

    // THEN
    assert.deepEqual(actual, expected);
  });
}
