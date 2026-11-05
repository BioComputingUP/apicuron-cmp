# Implementation Plan - Emmet-inspired Event Sourcing Abstractions for `libs/nestjs-kurrent`

This plan outlines the design and implementation of comprehensive Event Sourcing abstractions for `libs/nestjs-kurrent`, taking inspiration from [Emmet](https://github.com/event-driven-io/emmet). The implementation adds type-safe event management, the pure Decider pattern, mandatory AggregateRoot management, Projections with Read Model checkpointing, Reactors for side-effects, and an automated Catch-Up Subscription manager integrated with `@nestjs/cqrs`.

---

## Architecture & Core Design

```mermaid
flowchart TD
    subgraph CQRS & Command Layer
        C[CQRS Command] --> CH[NestJS CommandHandler - User Code]
        CH -->|1. Load events & hydrate| Repos[EventSourcedRepository - Library Code]
        Repos -->|Fetch stream| KDB[(KurrentDB)]
    end

    subgraph Pure Domain Layer
        CH -->|2. Invoke decide/handle| Domain[Decider OR EventSourcedAggregateRoot - User Code]
        Domain -->|State + Command = Events| E[Unrecorded Domain Events]
    end

    subgraph Persistence Layer
        CH -->|3. Append events with expected revision| Repos
        Repos -->|appendToStream| KDB
    end

    subgraph Read Model & Async Subscriptions
        SubMgr[KurrentSubscriptionManager - Library Code] -->|subscribeToStream / subscribeToAll| KDB
        SubMgr -->|Dispatch| P[Projection / Drizzle SQLite - User Code]
        SubMgr -->|Dispatch| R[Reactor / Side Effects - User Code]
    end
```

---

## Detailed Components & Implementation Strategy

### 1. Event Type & Instance Management (`libs/nestjs-kurrent/src/events/`)

Strictly separates **unrecorded domain events to be appended** from **recorded events read from streams**:

- **`DomainEvent<Type, Data, Meta>`**: Represents unrecorded events created in domain logic before persistence.
  - Structure: `{ type: Type, data: Data, metadata?: Meta }`
- **`RecordedEvent<Type, Data, Meta>`**: Represents events read back from KurrentDB streams.
  - Structure: `{ type: Type, data: Data, metadata: Meta, streamId: string, revision: bigint, position?: bigint, created: Date }`
- **`defineEvent<Type, DataSchema>()`**: Type-safe event definitions and factory builders.
- **Converters**: `toKurrentJsonEvent(event)` and `toRecordedEvent(resolvedEvent)`.

---

### 2. Pure Decider Pattern & `@nestjs/cqrs` Command Evaluation (`libs/nestjs-kurrent/src/decider/`)

#### Pure Decider Interface

Following Emmet's pure Decider pattern, the Decider is completely decoupled from command handlers, repositories, and framework infrastructure:

```ts
export interface Decider<State, Command, Event extends DomainEvent, Recorded = RecordedEvent> {
  initialState: () => State;
  evolve: (state: State, event: Event | Recorded) => State;
  decide: (command: Command, state: State) => Event | Event[];
}
```

#### Evaluation of `@nestjs/cqrs` `ICommand`

Before implementing `CommandHandler` integrations, we will evaluate whether `@nestjs/cqrs` `ICommand` is sufficient for Decider commands:

- `@nestjs/cqrs` commands are typed objects or class instances implementing `ICommand`.
- In the Decider pattern, commands are pure data objects (payloads).
- **Conclusion**: `@nestjs/cqrs` `ICommand` is fully compatible with Decider commands. We will ensure type utility helpers `CommandOf<Decider>` and `EventOf<Decider>` are provided so NestJS `ICommandHandler` can seamlessly accept `@nestjs/cqrs` command payloads and pass them directly to `decider.decide(command, state)`.

---

### 3. AggregateRoot Management & Responsibility Breakdown (`libs/nestjs-kurrent/src/aggregate/`)

> [!IMPORTANT]
> AggregateRoot management is a **core mandatory feature** of `libs/nestjs-kurrent`.

#### Responsibility Delineation (Library vs. User)

| Responsibility Area             | Library Implementation (`libs/nestjs-kurrent`)                                                                                                                                                                                                             | Application/User Implementation (`src/consent-manager`)                                                                                                                                               |
| :------------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`EventSourcedAggregateRoot`** | Base abstract class extending `@nestjs/cqrs` `AggregateRoot`. Provides `version` tracking, `apply(event, isNew)` event routing, `getUncommittedEvents()`, and `commit()`.                                                                                  | Extends `EventSourcedAggregateRoot`. Defines domain state properties, state mutating event appliers (e.g. `applyConsentGranted`), and domain command methods (e.g. `grantConsent`).                   |
| **`EventSourcedRepository`**    | Provides `loadAggregate(AggregateClass, streamId)` (reads stream events, instantiates aggregate, replays events) and `saveAggregate(aggregate, streamId)` (appends uncommitted events with expected revision to KurrentDB and calls `aggregate.commit()`). | Injected into command handlers via NestJS DI. Invoked by command handlers to load aggregate instances and persist state changes after command execution.                                              |
| **`CommandHandler`**            | Provides optional base class `DeciderCommandHandler` or repository helpers for NestJS command handlers.                                                                                                                                                    | Implements `@nestjs/cqrs` `@CommandHandler(Command)`. Retrieves input command, calls `repository.loadAggregate`, executes aggregate domain method (or Decider), and calls `repository.saveAggregate`. |

---

### 4. Event Sourced Repository (`libs/nestjs-kurrent/src/repository/`)

Provides unified repository support for both **Deciders** and **AggregateRoots**:

- `loadStream(streamId)`: Reads stream events from KurrentDB forwards from `START`.
- `loadAggregate<T extends EventSourcedAggregateRoot>(cls, streamId)`: Rehydrates an aggregate root instance.
- `saveAggregate(aggregate, streamId)`: Appends uncommitted events with expected revision and commits aggregate state.
- `loadAndExecuteDecider(streamId, decider, command)`: Pure decider execution workflow helper.

---

### 5. Projections & Read Model Management (`libs/nestjs-kurrent/src/projections/`)

- **`@Projection(options)` Decorator & `IProjection`**:
  - Maps stream events to read model updates (e.g. SQLite / Drizzle tables).
  - Explicit handler maps `on(EventType, handler)`.
- **`ICheckpointStore` & Read Model Checkpointing**:
  - Provides `InMemoryCheckpointStore` and `DrizzleCheckpointStore`.
  - Ensures atomic position tracking so projected events are processed idempotently (revision <= stored position is skipped).

---

### 6. Reactors (`libs/nestjs-kurrent/src/reactors/`)

- **`@Reactor(options)` Decorator & `IReactor`**:
  - Handles asynchronous side-effects (e.g., sending emails, external WebHooks, or dispatching new CQRS commands via `CommandBus`).
  - Includes checkpoint tracking to prevent re-executing side effects on service restart.

---

### 7. Catch-Up Subscriptions & Subscription Manager (`libs/nestjs-kurrent/src/subscriptions/`)

- **`KurrentSubscriptionManager`**:
  - Automatic discovery of `@Projection()` and `@Reactor()` providers using NestJS `ModulesContainer` & `ExplorerService`.
  - Maintains persistent catch-up subscriptions to streams (`$all`, `$ce-category`, or stream names).
  - Routes incoming events with resilience, checkpointing, and error logging.

---

### 8. Refactoring & Demonstration in `src/consent-manager`

- **Decider Integration**: Create `UserConsentDecider` in `src/consent-manager/user-consent.decider.ts`.
- **Aggregate Integration**: Update `user-consent.aggregate.ts` to extend `EventSourcedAggregateRoot`.
- **Command Handler Integration**: Update `grant-consent.command-handler.ts` to demonstrate executing commands via `EventSourcedRepository`.
- **Projection Integration**: Update `orcid-permission-granted.handler.ts` into a `@Projection()` with checkpointing.
- **Subscription Cleanup**: Replace custom subscriber and handler manager services with `nestjs-kurrent` subscription engine.

---

## Proposed Changes

### Component 1: `libs/nestjs-kurrent`

#### [NEW] `libs/nestjs-kurrent/src/events/domain-event.ts`

Unrecorded `DomainEvent` vs `RecordedEvent` interfaces and converters.

#### [NEW] `libs/nestjs-kurrent/src/events/event-factory.ts`

`defineEvent` helper for type-safe event creation.

#### [NEW] `libs/nestjs-kurrent/src/decider/decider.ts`

Pure `Decider` interface and type helpers (`CommandOf`, `EventOf`, `StateOf`).

#### [NEW] `libs/nestjs-kurrent/src/aggregate/event-sourced-aggregate-root.ts`

Mandatory `EventSourcedAggregateRoot` extending `@nestjs/cqrs` `AggregateRoot` with revision management.

#### [NEW] `libs/nestjs-kurrent/src/repository/event-sourced-repository.ts`

Repository supporting both Deciders and AggregateRoots with optimistic concurrency control.

#### [NEW] `libs/nestjs-kurrent/src/projections/projection.decorator.ts`

`@Projection(options)` decorator and `IProjection` interface.

#### [NEW] `libs/nestjs-kurrent/src/projections/checkpoint-store.ts`

`ICheckpointStore` interface, `InMemoryCheckpointStore`, and `DrizzleCheckpointStore`.

#### [NEW] `libs/nestjs-kurrent/src/reactors/reactor.decorator.ts`

`@Reactor(options)` decorator and `IReactor` interface.

#### [NEW] `libs/nestjs-kurrent/src/subscriptions/subscription.manager.ts`

Automated catch-up subscription manager for projections and reactors.

#### [MODIFY] `libs/nestjs-kurrent/src/index.ts`

Export all new abstractions.

#### [MODIFY] `libs/nestjs-kurrent/src/nestjs-kurrent.module.ts`

Register providers and exports.

---

### Component 2: `src/consent-manager`

#### [NEW] `src/consent-manager/user-consent.decider.ts`

Pure `UserConsentDecider` implementing `Decider`.

#### [MODIFY] `src/consent-manager/user-consent.aggregate.ts`

Refactor to extend `EventSourcedAggregateRoot`.

#### [MODIFY] `src/consent-manager/command-handlers/grant-consent.command-handler.ts`

Use `EventSourcedRepository` with Decider/AggregateRoot.

#### [MODIFY] `src/consent-manager/event-handlers/orcid-permission-granted.handler.ts`

Convert to `@Projection()` with checkpoint tracking.

#### [DELETE] `src/consent-manager/services/subscription.service.ts`

Replaced by `KurrentSubscriptionManager`.

#### [DELETE] `src/consent-manager/services/event-handler-manager.service.ts`

Replaced by `nestjs-kurrent` auto-discovery.

---

## Verification & Specific Test Compliance Plan

### Unit & Integration Test Specifications

Each component will have dedicated unit tests verifying explicit compliance rules:

1. **Event Type & Instance Management (`events.spec.ts`)**:
   - [ ] **Data Formatting**: Verify `defineEvent()` creates valid event definitions with type branding.
   - [ ] **Serialization / Deserialization**: Verify `toKurrentJsonEvent()` correctly maps domain events to KurrentDB JSON payload structure.
   - [ ] **Recorded Event Conversion**: Verify `toRecordedEvent()` accurately extracts `revision`, `streamId`, `position`, and `created` timestamp from KurrentDB `ResolvedEvent`.
   - [ ] **Metadata Propagation**: Verify custom metadata (e.g. `correlationId`, `causationId`) is preserved across conversions.

2. **Pure Decider Pattern (`decider.spec.ts`)**:
   - [ ] **Initial State**: Verify `decider.initialState()` returns expected default state.
   - [ ] **State Evolution**: Verify `decider.evolve(state, event)` deterministically computes new state without side effects.
   - [ ] **Decision Execution**: Verify `decider.decide(command, state)` generates correct domain events (single event, multiple events, or empty array for idempotent commands).
   - [ ] **Validation / Rejection**: Verify `decide()` throws domain errors when command violates business rules against state.

3. **AggregateRoot Management (`aggregate.spec.ts`)**:
   - [ ] **Hydration**: Verify `loadFromHistory(events)` rehydrates aggregate state by applying recorded events sequentially.
   - [ ] **Version Tracking**: Verify `version` property reflects the exact revision of the last applied event.
   - [ ] **Uncommitted Events**: Verify calling `apply(event)` records uncommitted events and increments state.
   - [ ] **Commit Lifecycle**: Verify calling `commit()` returns uncommitted events and resets uncommitted buffer.

4. **Event Sourced Repository (`repository.spec.ts`)**:
   - [ ] **Stream Hydration**: Verify `loadAggregate()` reads stream events from KurrentDB and returns hydrated aggregate.
   - [ ] **Optimistic Concurrency**: Verify `saveAggregate()` appends events using `streamState: aggregate.version` (expected revision).
   - [ ] **Concurrency Conflict Handling**: Verify repository maps KurrentDB `WrongExpectedVersionError` to a domain-specific `ConcurrencyException`.
   - [ ] **Decider Workflow**: Verify `loadAndExecuteDecider()` loads stream, runs `decide()`, and appends generated events atomically.

5. **Projections & Read Models (`projection.spec.ts`)**:
   - [ ] **Event Routing**: Verify `@Projection` routes events to registered handler functions based on `type`.
   - [ ] **Idempotency Guard**: Verify events with `revision <= storedCheckpoint` are skipped to prevent duplicate projection.
   - [ ] **Checkpoint Storage**: Verify `ICheckpointStore.storeCheckpoint()` updates stored position after successfully handling an event.
   - [ ] **Error Isolation**: Verify projection errors do not corrupt the checkpoint store.

6. **Reactors (`reactor.spec.ts`)**:
   - [ ] **Side-Effect Triggering**: Verify `@Reactor` handlers execute when target events arrive.
   - [ ] **Position Tracking**: Verify reactor checkpoint store persists last processed position so side-effects are not re-executed on restart.

7. **Catch-Up Subscription Manager (`subscription-manager.spec.ts`)**:
   - [ ] **Auto-Discovery**: Verify NestJS module container scanning correctly identifies all `@Projection` and `@Reactor` providers.
   - [ ] **Lifecycle**: Verify `KurrentSubscriptionManager.onModuleInit()` connects subscriptions and `onModuleDestroy()` closes streams gracefully.
   - [ ] **Error Resilience**: Verify subscription stays active or reconnects if individual event handlers fail.

---

## Execution Commands

Run all tests:

```bash
npm test
```

Run build:

```bash
npm run build
```

Run linter:

```bash
npm run lint
```
