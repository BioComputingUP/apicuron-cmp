/** A human-readable message for a caught error: API message, then `Error.message`, then `fallback`. */
export function errorMessage(err: unknown, fallback: string): string {
  const e = err as { error?: { message?: unknown }; message?: unknown } | null;
  if (typeof e?.error?.message === 'string' && e.error.message) return e.error.message;
  if (typeof e?.message === 'string' && e.message) return e.message;
  return fallback;
}
