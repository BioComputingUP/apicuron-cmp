export function assertError(error: unknown): asserts error is Error {
  if (!(error instanceof Error))
    throw new Error(
      `Unknown error thrown, expected an Error instance received ${error?.toString()}`,
    );
}
