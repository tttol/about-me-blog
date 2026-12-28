import { publicationDate } from '../src/utils/publication-date.mjs';

/**
 * Apply Git's NUL-separated additions and renames to the publication history.
 * Replaying a push must leave previously recorded dates unchanged.
 * @param {Readonly<Record<string, string>>} dates
 * @param {string} changes Output of git diff --name-status -z --diff-filter=AR
 * @param {Date} pushedAt
 * @returns {Readonly<Record<string, string>>}
 */
export function recordPublicationDates(dates, changes, pushedAt) {
  const entries = new Map(Object.entries(dates));
  const fields = changes.split('\0');
  const timestamp = publicationDate(pushedAt);
  for (let i = 0; i < fields.length - 1;) {
    const status = fields[i++];
    const previous = status.startsWith('R') ? fields[i++] : undefined;
    const path = fields[i++];
    if (!/\.mdx?$/.test(path)) continue;
    const key = path.replace(/\.mdx?$/, '');
    if (entries.has(key)) continue;

    const oldKey = previous?.replace(/\.mdx?$/, '');
    const original = oldKey && entries.get(oldKey);
    if (oldKey && original) entries.delete(oldKey);
    entries.set(key, original ?? timestamp);
  }
  return Object.fromEntries([...entries].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
}
