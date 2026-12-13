export const INVALID_DATE_LABEL = 'Date unavailable';

// Spaceflight News API appends an attribution line to many summaries, e.g.
// "…content…\nThe post <title> appeared first on <site>." Strip only that
// exact trailing boilerplate; legitimate summary text is untouched.
const ATTRIBUTION_PATTERN =
  /\s*The post\s+.+?\s+appeared first on\s+.+?\.?\s*$/;

export function cleanSummary(summary: string): string {
  return summary.replace(ATTRIBUTION_PATTERN, '').trim();
}

export function formatPublishedDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return INVALID_DATE_LABEL;
  }
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
