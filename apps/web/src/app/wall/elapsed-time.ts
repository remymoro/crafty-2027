const format = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' });
const UNITS = [
  ['day', 86_400_000],
  ['hour', 3_600_000],
  ['minute', 60_000],
] as const;

// « il y a 5 minutes », « hier », « il y a 3 jours »
export function elapsedTime(now: Date, publishedAt: Date): string {
  const elapsed = now.getTime() - publishedAt.getTime();
  const found = UNITS.find(([, duration]) => elapsed >= duration);
  return found ? format.format(-Math.floor(elapsed / found[1]), found[0]) : "à l'instant";
}
