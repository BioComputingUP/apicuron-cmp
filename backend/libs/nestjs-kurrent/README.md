# NestJS Kurrent

An Emmet-inspired Event Sourcing library for NestJS, deeply integrated with `@nestjs/cqrs` and EventStoreDB/KurrentDB.

This library provides a comprehensive set of abstractions to build event-sourced applications using pure functions (Deciders) or object-oriented structures (Aggregates), along with automated projections and subscriptions.

## Critical Configuration Warnings
When configuring your subscriptions, it is vital to select the correct error strategy to prevent corrupting your data:

- **Projections**: Must use `errorStrategy: 'retry'`. Projections require strict chronological ordering. Skipping a failing event permanently corrupts the read model's state. The stream must halt until the issue is fixed.
- **Reactors**: Should generally use `errorStrategy: 'dead-letter'`. Reactors (side-effects) are usually order-independent. A failing event can be routed to a dead-letter queue so the stream is not permanently halted.

---

## Rapid Development with `defineModel` (Recommended)

For developers familiar with MVC and Redux Toolkit, `defineModel` provides a simple way to build event-sourced services without CQRS boilerplate. It auto-generates the pure `Decider` and an injectable NestJS `Service`.

### 1. Define Your Model
```typescript
import { defineModel, defineEvent } from '@app/nestjs-kurrent';

// Define Events
export const OrcidPermissionGrantedEvent = defineEvent<
  'OrcidPermissionGranted',
  { userId: string; orcidId: string; scopes: string[] }
>('OrcidPermissionGranted');

import { Injectable } from '@nestjs/common';

// Define Model (Generates Decider and Service)
@Injectable()
export class UserConsentModel extends defineModel({
  name: 'user-consent',
  initialState: () => ({ granted: false, scopes: [] }),
  
  // The 'decide' phase (Business Logic)
  operations: {
    grantConsent: (state, orcidId: string, scopes: string[]) => {
      if (state.granted) throw new Error('Already granted');
      return OrcidPermissionGrantedEvent({ userId: 'auto-injected-id', orcidId, scopes });
    }
  },

  // The 'evolve' phase (State mutations)
  reducers: {
    OrcidPermissionGranted: (state, event: typeof OrcidPermissionGrantedEvent.Type) => {
      state.granted = true;
      state.scopes = event.data.scopes;
      return state;
    }
  }
}) {}
```

### 2. Use the Auto-Generated Service
Provide `UserConsentModel.Service` in your module and inject it into your controller.

```typescript
import { Controller, Post, Body, Param } from '@nestjs/common';

@Controller('consent')
export class UserConsentController {
  constructor(private readonly consentService: UserConsentModel) {}

  @Post(':userId/grant')
  async grant(@Param('userId') userId: string, @Body() body: any) {
    // Strongly-typed operation!
    await this.consentService.grantConsent(userId, body.orcidId, body.scopes);
  }
}
```

---

## Advanced Usage: Strict CQRS

If you prefer a strict separation of concerns, you can build your Deciders and Command Handlers manually.

### 1. Define Your Events
Use `defineEvent` to create type-safe event factories. This ensures your domain events are structured correctly before persistence.

```typescript
import { defineEvent } from '@app/nestjs-kurrent';

export const OrcidPermissionGrantedEvent = defineEvent<
  'OrcidPermissionGranted',
  { userId: string; orcidId: string; scopes: string[] }
>('OrcidPermissionGranted');
```

### 2. Implement Business Logic (The Decider)
The Decider is a pure pattern completely decoupled from the framework. It defines the initial state, how state evolves given an event, and how commands generate new events.

```typescript
import { Decider } from '@app/nestjs-kurrent';

type State = { granted: boolean; scopes: string[] };
type Command = { userId: string; orcidId: string; scopes: string[] };
type Event = ReturnType<typeof OrcidPermissionGrantedEvent>;

export const UserConsentDecider: Decider<State, Command, Event> = {
  initialState: () => ({ granted: false, scopes: [] }),
  
  evolve: (state, event) => {
    if (OrcidPermissionGrantedEvent.is(event)) {
      return { granted: true, scopes: event.data.scopes };
    }
    return state;
  },
  
  decide: (command, state) => {
    // Validate command against state, then return a new DomainEvent
    return OrcidPermissionGrantedEvent({ 
      userId: command.userId, 
      orcidId: command.orcidId,
      scopes: command.scopes 
    });
  }
};
```

*(Note: You can also extend the `EventSourcedAggregateRoot` class if you prefer an OOP approach over pure Deciders).*

### 3. Execute Commands via the Repository
In your NestJS Command Handlers, use the `EventSourcedRepository` to load the stream, execute the decider, and save the resulting events back to the database.

```typescript
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { EventSourcedRepository } from '@app/nestjs-kurrent';

export class GrantConsentCommand {
  constructor(
    public readonly userId: string,
    public readonly orcidId: string,
    public readonly scopes: string[]
  ) {}
}

@CommandHandler(GrantConsentCommand)
export class GrantConsentHandler implements ICommandHandler<GrantConsentCommand> {
  constructor(private readonly repository: EventSourcedRepository) {}

  async execute(command: GrantConsentCommand) {
    const streamId = `user-consent-${command.userId}`;
    
    // Automatically loads state, runs the decider, appends new events, and manages optimistic concurrency
    await this.repository.loadAndExecuteDecider(
      streamId,
      UserConsentDecider,
      command
    );
  }
}
```

### 4. Create Projections for Read Models
Use the `@Projection` decorator to automatically listen to streams and update your read models (e.g., a SQL database). The library handles checkpointing automatically to ensure idempotency.

```typescript
import { Projection, IProjection, RecordedEvent } from '@app/nestjs-kurrent';
import { OrcidPermissionGrantedEvent } from './events'; // Example import path

@Projection({ 
  name: 'UserConsentReadModel', 
  stream: '$ce-user-consent',
  errorStrategy: 'retry' // Critical: Halt stream on failure to maintain strict ordering
})
export class OrcidPermissionGrantedHandler implements IProjection {
  async handle(event: RecordedEvent) {
    if (OrcidPermissionGrantedEvent.isRecorded(event)) {
      // Update your database (e.g., using Drizzle or TypeORM)
      // The framework ensures this is only called once per event via checkpoints
    }
  }
}
```

### 5. Handle Side-Effects with Reactors
For async tasks like sending emails or dispatching other commands, use the `@Reactor` decorator.

```typescript
import { Reactor, IReactor, RecordedEvent } from '@app/nestjs-kurrent';

@Reactor({ 
  name: 'SyncNotificationReactor', 
  stream: '$ce-user-consent',
  errorStrategy: 'dead-letter' // Safely route failures to a dead-letter queue
})
export class SyncNotificationReactor implements IReactor {
  async handle(event: RecordedEvent) {
    // Execute side-effects when events are recorded
  }
}
```

### 6. Register with NestJS
The `KurrentSubscriptionManager` will automatically discover your projections and reactors. Ensure your components are provided in a module that imports the `NestjsKurrentModule`.
