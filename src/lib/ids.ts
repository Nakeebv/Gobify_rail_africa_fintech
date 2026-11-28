/** Id guards.
 *
 * Route params are attacker-controlled strings. Passing one straight into a
 * `uuid` column makes Postgres raise a cast error, which surfaces as a 500
 * instead of a 404. Every dynamic route validates before querying.
 */
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}
