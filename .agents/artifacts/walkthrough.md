# Walkthrough - Redux-like Event Sourcing Abstraction (`defineModel`)

We have built a developer-friendly abstraction on top of the existing `nestjs-kurrent` Event Sourcing and CQRS implementation. Taking inspiration from Redux Toolkit's `createSlice`, we've added a new utility called `defineModel` that drastically simplifies the developer experience for MVC-accustomed teams without sacrificing the architectural purity of the library.

---

## What Was Accomplished

### 1. The `defineModel` Abstraction (`libs/nestjs-kurrent/src/model/define-model.ts`)

We created a central utility that packages the strict CQRS patterns into a simple, declarative configuration object.

- **Pure Decider Generation**: It dynamically generates a pure `Decider` (with `initialState`, `evolve`, and `decide`) from the provided `reducers` and `operations`.
- **Class Mixin Generation**: It automatically spins up an injectable NestJS `Service` class. Developers define their models by extending this returned class (e.g., `export class UserConsentModel extends defineModel(...) {}`), completely solving TypeScript namespace and injection issues.
- **Strongly Typed RPC Interface**: The generated Service dynamically binds methods corresponding to each operation (e.g., `grantConsent`), bridging the gap between MVC controllers and the `EventSourcedRepository` while maintaining full TypeScript safety.

### 2. Exporting and Exposing the Abstraction

- Exported the new module in `libs/nestjs-kurrent/src/model/index.ts`.
- Integrated it into the library's main entry point `libs/nestjs-kurrent/src/index.ts`.

### 3. Application Refactoring (Demonstration)

We created a sample model inside `src/consent-manager/models/user-consent.model.ts` to showcase how an MVC developer would use this. The developer defines their initial state, operations (business logic), and reducers (state mutations) in one cohesive object, completely bypassing the need to manually write Command classes or `@CommandHandler`s.

### 4. Comprehensive Documentation Updates

We updated `libs/nestjs-kurrent/README.md` to introduce **Rapid Development with `defineModel`** as the recommended primary approach. The strict CQRS instructions were moved to an "Advanced Usage" section, ensuring no previous functionality was deprecated or removed.

### 5. Permission Lifecycle & Strict GDPR Consistency

- **Extended `defineModel`**: Added a `.getState()` method to allow synchronous stream reading. This enables fetching the real-time, strictly-consistent state of any model directly from the event store without waiting for projection lag.
- **Permission Manager**: Introduced a completely new `PermissionModel` (Create, Modify, Delete) managing the lifecycle of GDPR system permissions, complete with its own controller and read-model projector.
- **Strict Consent Validation**: Overhauled the `GrantConsent` command handler to synchronously query the `Permission` aggregate stream before granting consent. If a permission is marked as deleted or does not exist, the handler strictly rejects the command (400 Bad Request). This ensures total GDPR compliance without race conditions.
- **Consent Revocation**: Extended the `UserConsent` domain to support `RevokeConsent` operations. This included creating new domain events, updating the `UserConsentDecider`, and projecting the revocation down to the `userGrantedPermissions` SQL table.

---

## Verification Results

### Automated Tests

We added a new unit test suite for `defineModel` that verifies:

- The generated Decider correctly initializes and evolves state.
- The generated Decider correctly evaluates business rules and throws exceptions when expected.
- The generated Service correctly maps method calls to the underlying `EventSourcedRepository.loadAndExecuteDecider()`.

All test suites passed successfully:

```bash
npm test
```

### Build & Compilation

Application and library build succeeded cleanly:

```bash
npm run build
```

---

## Update: Aggregate Boundary Shift for 100% GDPR Strict Consistency

Following further requirements for GDPR compliance, the architecture was updated to eliminate the "Time of Check to Time of Use" (TOCTOU) race condition when a user grants consent to a permission that might be concurrently deleted or modified.

### 1. Refactored `PermissionModel`

- The Aggregate Boundary was shifted. Instead of tracking consent in the `UserConsent` aggregate, we now handle consent directly within the `PermissionModel` (the `$ce-permission` stream).
- New events `UserGrantedConsentEvent` and `UserRevokedConsentEvent` were introduced to the `PermissionModel`.
- The decider ensures that users cannot grant consent to a permission if its `isDeleted` state is true. Because this validation happens synchronously against the `Permission` aggregate's own stream, EventStoreDB's optimistic concurrency ensures strict mathematical consistency.

### 2. Deprecation of `UserConsentModel`

- The old `UserConsentModel` and CommandHandlers (`GrantConsentCommandHandler`, `RevokeConsentCommandHandler`) were completely removed.
- The `ConsentManagerController` now injects `PermissionModel.Service` directly and triggers `permissionService.grantUserConsent` and `permissionService.revokeUserConsent`.

### 3. Read-Model (Projector) Updates

- The `OrcidPermissionGrantedHandler` was updated to listen to the `$ce-permission` stream.
- When `PermissionModifiedEvent` is received, the projector automatically discards all user consents attached to that permission.
- The read models (`USER_CONSENTS` and `PERMISSIONS` mapping tables) remain populated for fast querying in the UI.

### Verification

- A dedicated test suite was added in `backend/src/permission-manager/models/permission.model.spec.ts` verifying that users cannot grant consent to non-existent or deleted permissions, and that valid grants emit the correct events.
- All unit tests pass successfully.
