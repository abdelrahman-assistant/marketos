/**
 * Next.js hides errors thrown from server actions in production ("Minified
 * React error #441"), so actions that need to show a validation or provider
 * message return it as a value instead of throwing. Wrap the body with safe().
 */
export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string }

export async function safe<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Failed' }
  }
}
