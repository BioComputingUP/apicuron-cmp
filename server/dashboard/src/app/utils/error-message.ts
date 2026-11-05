/** The `message` field of an API error body (`HttpErrorResponse.error.message`), if any. */
export function apiErrorMessage(err: unknown): string | undefined {
  const body = (err as { error?: { message?: unknown } } | null)?.error;
  return typeof body?.message === 'string' && body.message ? body.message : undefined;
}

/** A human-readable message for a caught error: API message, then `Error.message`, then `fallback`. */
export function errorMessage(err: unknown, fallback: string): string {
  const own = (err as { message?: unknown } | null)?.message;
  return apiErrorMessage(err) ?? (typeof own === 'string' && own ? own : fallback);
}
