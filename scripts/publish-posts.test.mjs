import assert from 'node:assert/strict';
import test from 'node:test';
import { recordPublicationDates } from './publication-dates.mjs';

const firstDate = '2024-12-26T16:21:00+09:00';
const pushedDate = '2027-01-01T00:05:00+09:00';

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
