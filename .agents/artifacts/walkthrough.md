# Walkthrough - Emmet-inspired Event Sourcing Abstractions for `libs/nestjs-kurrent`

We have implemented a comprehensive set of Event Sourcing abstractions for `libs/nestjs-kurrent` taking inspiration from [Emmet](https://github.com/event-driven-io/emmet), integrated with `@nestjs/cqrs`, and refactored the `src/consent-manager` application to demonstrate these patterns.

---

## What Was Accomplished

### 1. Event Type & Instance Management (`libs/nestjs-kurrent/src/events/`)
- **`DomainEvent<Type, Data, Metadata>`**: Interface for unrecorded domain events before persistence.
- **`RecordedEvent<Type, Data, Metadata>`**: Interface for events read from KurrentDB streams (`streamId`, `revision`, `position`, `created`).
- **`defineEvent(type)`**: Helper creating type-safe event factories with type guard methods (`is`, `isRecorded`).
- **`toKurrentJsonEvent` & `toRecordedEvent`**: Converters between domain objects and KurrentDB payload structures.

### 2. Pure Decider Pattern (`libs/nestjs-kurrent/src/decider/`)
- **`Decider<State, Command, Event, Recorded>`**: Pure interface with `initialState()`, `evolve(state, event)`, and `decide(command, state)`.
- Fully decoupled from framework and database infrastructure.

### 3. AggregateRoot Management (`libs/nestjs-kurrent/src/aggregate/`)
- **`EventSourcedAggregateRoot`**: Extends `@nestjs/cqrs` `AggregateRoot`. Maintains stream version (`revision`), rehydrates state from history (`loadFromHistory`), tracks uncommitted events (`applyEvent`), and manages commit lifecycle (`commitDomainEvents`).

### 4. Event Sourced Repository (`libs/nestjs-kurrent/src/repository/`)
- **`EventSourcedRepository`**:
  - `readStream(streamId)`: Reads stream events from `START`.
  - `loadAggregate(AggregateClass, streamId)`: Rehydrates aggregate instances.
  - `saveAggregate(aggregate, streamId)`: Appends uncommitted events with expected revision and handles optimistic concurrency (`ConcurrencyException`).
  - `loadAndExecuteDecider(streamId, decider, command)`: Loads stream, evolves state, evaluates decider, and appends new events.

### 5. Projections, Read Models & Checkpoints (`libs/nestjs-kurrent/src/projections/`)
- **`@Projection({ name, stream })`**: Class decorator for read model projection handlers implementing `IProjection`.
- **`ICheckpointStore` & `InMemoryCheckpointStore`**: Abstract class and default store for position tracking and idempotency guards (`revision <= checkpoint`).

### 6. Reactors (`libs/nestjs-kurrent/src/reactors/`)
- **`@Reactor({ name, stream })`**: Class decorator for asynchronous side-effect handlers implementing `IReactor`.

### 7. Automated Catch-Up Subscriptions (`libs/nestjs-kurrent/src/subscriptions/`)
- **`KurrentSubscriptionManager`**: Discovers `@Projection` and `@Reactor` providers across NestJS modules using `ModulesContainer`, maintains catch-up subscriptions to streams, and routes events with checkpointing and error handling.
  - **Resilience and Optimization Fixes**: 
    - Optimized stream `fromRevision` by intelligently querying the `CheckpointStore` for the minimum required position.
    - Added resilient auto-reconnects to `subscribeToStream` via RxJS `defer` and `retry`.
    - Fixed error handling to correctly pause and retry (or route to a `DeadLetterHandler`) when a projection or reactor throws an error, preventing silent data loss.
    - Implemented checkpoint batching configuration (`SubscriptionManagerOptions`) to reduce database load.

### 8. Application Refactoring (`src/consent-manager`)
- Created `UserConsentDecider` in `src/consent-manager/user-consent.decider.ts`.
- Refactored `UserConsentAggregate` in `src/consent-manager/user-consent.aggregate.ts` to extend `EventSourcedAggregateRoot`.
- Refactored `GrantConsentCommandHandler` in `src/consent-manager/command-handlers/grant-consent.command-handler.ts` to execute commands via `EventSourcedRepository`.
- Refactored `OrcidPermissionGrantedHandler` in `src/consent-manager/event-handlers/orcid-permission-granted.handler.ts` into a `@Projection()`.
- Cleaned up obsolete custom subscription services.

---

## Verification Results

### Automated Tests
All 9 test suites (19 unit & integration tests) passed:
- `libs/nestjs-kurrent/src/events/events.spec.ts`
- `libs/nestjs-kurrent/src/decider/decider.spec.ts`
- `libs/nestjs-kurrent/src/aggregate/aggregate.spec.ts`
- `libs/nestjs-kurrent/src/repository/repository.spec.ts`
- `libs/nestjs-kurrent/src/projections/projection.spec.ts`
- `libs/nestjs-kurrent/src/subscriptions/subscription-manager.spec.ts`
- `libs/nestjs-kurrent/src/nestjs-kurrent.service.spec.ts`
- `src/consent-manager/event-handlers/orcid-permission-granted-handler.spec.ts`
- `src/app.controller.spec.ts`

Command executed:
```bash
npm test
```

### Build & Compilation
Application and library build succeeded cleanly:
```bash
npm run build
```
