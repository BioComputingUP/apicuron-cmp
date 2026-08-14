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
- **`KurrentSubscriptionManager`**: Discovers `@Projection` and `@Reactor` providers across NestJS modules using `ModulesContainer`, and delegates stream lifecycle management by instantiating `KurrentStreamSubscription` instances.
- **`KurrentStreamSubscription`**: A dedicated abstraction extracted to manage the lifecycle of a single stream. It maintains catch-up subscriptions, applies RxJS resilience (reconnects/retries), manages per-stream checkpointing state (batching), and routes events to assigned handlers. This enforces the Single Responsibility Principle and highly decouples the NestJS DI from the underlying KurrentDB subscription logic.
  > [!WARNING]
  > **Architectural Note on Error Strategies (`dead-letter` vs `retry`)**: 
  > The `KurrentStreamSubscription` mechanically commits the checkpoint *after* successfully routing a failing event to the `DeadLetterHandler` (to prevent the stream from permanently halting). However, using `errorStrategy: 'dead-letter'` is an architectural anti-pattern for `@Projection`s because Projections require strict chronological ordering; skipping an event permanently corrupts the read model's state. `dead-letter` is highly recommended for order-independent `@Reactor`s (side-effects), but `@Projection`s should almost always use `errorStrategy: 'retry'` to halt the stream until the underlying issue is fixed.

### 8. Application Refactoring (`src/consent-manager`)
- Created `UserConsentDecider` in `src/consent-manager/user-consent.decider.ts`.
- Refactored `UserConsentAggregate` in `src/consent-manager/user-consent.aggregate.ts` to extend `EventSourcedAggregateRoot`.
- Refactored `GrantConsentCommandHandler` in `src/consent-manager/command-handlers/grant-consent.command-handler.ts` to execute commands via `EventSourcedRepository`.
- Refactored `OrcidPermissionGrantedHandler` in `src/consent-manager/event-handlers/orcid-permission-granted.handler.ts` into a `@Projection()`.
- Cleaned up obsolete custom subscription services.

### 9. Documentation
- Created `README.md` for `libs/nestjs-kurrent` to provide usage instructions based on the implemented patterns.
- Configured automated reviewer agents in `.agents/agents/` to independently verify specific sections of the README.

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
