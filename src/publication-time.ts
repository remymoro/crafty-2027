export function publicationTime(now: Date, publishedAt: Date): string {
  const elapsedMs = now.getTime() - publishedAt.getTime();
  const minutes = Math.floor(elapsedMs / 60_000);

  if (minutes < 1) {
    return 'less than a minute ago';
  }
  if (minutes < 2) {
    return '1 minute ago';
  }
  return `${minutes} minutes ago`;
}
