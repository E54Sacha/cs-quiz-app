// Days are the player's local calendar days as "YYYY-MM-DD" strings (they sort and compare as text).

const pad = (n: number) => String(n).padStart(2, "0");

export function localDay(now = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** "YYYY-MM-DD" plus n days (n can be negative). */
export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00`); // noon: daylight saving can't push it to another day
  d.setDate(d.getDate() + n);
  return localDay(d);
}
