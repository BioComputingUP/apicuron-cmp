
export class ConcurrencyException extends Error {
    constructor(streamId: string, expectedRevision: bigint, cause?: Error) {
        super(
            `Concurrency conflict on stream '${streamId}'. Expected revision: ${expectedRevision}`
        );
        this.name = 'ConcurrencyException';
        this.cause = cause;
    }
}
