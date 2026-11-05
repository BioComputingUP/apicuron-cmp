export interface AggregateSnapshot<State = unknown> {
  streamId: string;
  revision: bigint;
  state: State;
  timestamp: Date;
}

export abstract class ISnapshotStore {
  abstract getSnapshot<State>(
    streamId: string,
  ): Promise<AggregateSnapshot<State> | null>;
  abstract saveSnapshot<State>(
    snapshot: AggregateSnapshot<State>,
  ): Promise<void>;
}

export class InMemorySnapshotStore extends ISnapshotStore {
  private snapshots = new Map<string, AggregateSnapshot>();

  getSnapshot<State>(
    streamId: string,
  ): Promise<AggregateSnapshot<State> | null> {
    const snap = this.snapshots.get(streamId);
    return Promise.resolve(snap ? (snap as AggregateSnapshot<State>) : null);
  }

  saveSnapshot<State>(snapshot: AggregateSnapshot<State>): Promise<void> {
    this.snapshots.set(snapshot.streamId, snapshot);
    return Promise.resolve();
  }
}
