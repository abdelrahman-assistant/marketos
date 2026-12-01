/**
 * Next.js hides errors thrown from server actions in production ("Minified
 * React error #441"), so actions that need to show a validation or provider
 * message return it as a value instead of throwing. Wrap the body with safe().
 *
 * Both branches expose `error` and `data` so existing call sites that read
 * either keep compiling; check `ok` (or `error`) before using `data`.
 * Handlers that already return `{ error: string }` instead of throwing are
 * turned into a failed result by safe() as well.
 */
export type ActionResult<T> =
  | { ok: true; data: T; error?: undefined }
  | { ok: false; error: string; data?: T }

export async function safe<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    const data = await fn()
    if (data && typeof data === 'object' && 'error' in (data as Record<string, unknown>)) {
      const message = (data as { error?: unknown }).error
      if (typeof message === 'string' && message) {
        return { ok: false, error: message, data }
      }
    }
    return { ok: true, data }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Failed' }
  }
}

/** Unwrap an ActionResult on a page read: a failed read should surface the
 * same way it did before (an error page), not render empty data. */
export function must<T>(r: ActionResult<T>): T {
  if (!r.ok) throw new Error(r.error)
  return r.data
}

/** must() for a pending action call, for use inside Promise.all([...]). */
export async function mustAsync<T>(p: Promise<ActionResult<T>>): Promise<T> {
  return must(await p)
}

/** Extract the data type an action returns: ActionData<Awaited<ReturnType<typeof action>>>. */
export type ActionData<R> = R extends ActionResult<infer T> ? T : never
