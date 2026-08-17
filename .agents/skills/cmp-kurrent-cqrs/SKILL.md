---
name: cmp-kurrent-cqrs
description: Specialized architectural guidelines for Event Sourcing and CQRS patterns using KurrentDB in the apicuron-cmp backend for GDPR compliance.
---

# CMP Kurrent CQRS & Event Sourcing

This skill governs the specialized architectural patterns in the `backend` directory regarding KurrentDB.

## 1. Context & GDPR Compliance
The APICURON Consent Management Platform (apicuron-cmp) backend utilizes Event Sourcing and the Command Query Responsibility Segregation (CQRS) pattern using **KurrentDB**. 
- KurrentDB's append-only event log inherently provides a verifiable, anti-tampering audit trail.
- This is a critical requirement for GDPR's Demonstration of Compliance obligation.

## 2. Key Directories
- `/backend/src/consent-manager`: Manages the lifecycle of user consents.
- `/backend/src/permission-manager`: Manages underlying permissions.
- `/backend/src/orcid`: Handles ORCID related actions/integrations.

## 3. Workflows
When implementing or modifying features in these domains, strictly adhere to the following workflows:

### Gather Consent
When a user offers or withdraws consent via the web component, the API must perform actions asynchronously:
- **Update the event log:** Commands must validate business logic and emit Domain Events.
- **Publish State:** A new state must be published via the API to notify subscribers (APICURON & partner resources).

### Query Consent
- **Authoritative Interface:** The Web Server functions as the authoritative Query Interface for consent data.
- **Synchronous Retrieval:** Read models (Queries) must facilitate the synchronous retrieval of the aggregated consent state for a data subject.
- **Independence:** This must operate independently of the asynchronous event-driven workflows, ensuring partners get immediate access to the most recent consolidated consent record.

## 4. Tooling
- KurrentDB client: `@kurrent/kurrentdb-client`
- NestJS wrapper: `@biocomputingup/nestjs-kurrent`

*For general backend guidelines, refer to the `cmp-backend` skill.*
