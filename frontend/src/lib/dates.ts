/** The API returns UTC timestamps, sometimes without a timezone suffix. */
export function parseServerDate(s: string): Date {
  const hasTimezone = /(Z|[+-]\d{2}:\d{2})$/.test(s);
  return new Date(hasTimezone ? s : s + "Z");
}
