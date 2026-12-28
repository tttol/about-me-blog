/**
 * Format a publication instant in Japan Standard Time (UTC+09:00).
 * @param {Date} instant
 * @returns {string} ISO 8601 timestamp
 */
export function publicationDate(instant) {
  const jst = new Date(instant.getTime() + 9 * 60 * 60 * 1000);
  return jst.toISOString().slice(0, 19) + '+09:00';
}
