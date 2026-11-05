---
title: Audit trail
description: Use the event log to show when and how consent was given or withdrawn.
---

The GDPR requires you to be able to **demonstrate** that a person consented (Art. 7(1)). The CMP records every action as an **event** in an append-only log (KurrentDB). Events are never modified or deleted by the application.

| Event                | Recorded when                                        |
| -------------------- | ---------------------------------------------------- |
| `ClauseCreated`      | An admin created a clause (with its exact wording)   |
| `ClauseModified`     | An admin changed a clause's wording                  |
| `ClauseDeleted`      | An admin retired a clause                            |
| `UserGrantedConsent` | A contributor, signed in with ORCID, granted consent |
| `UserRevokedConsent` | A contributor revoked consent                        |

Each event carries a timestamp. Admin actions also record which administrator performed them.

## Answering "when did this person consent?"

1. Ask your technical team for access to the KurrentDB web UI. It runs on the internal network, never on the public internet.
2. Open **Stream Browser** and choose the clause's stream: `clause-<identifier>`, e.g. `clause-share-with-apicuron`.
3. Look for the events that carry the contributor's ORCID iD (`orcidId`). They appear in order, so you can see each grant and revocation with its timestamp.
4. The `ClauseCreated` and `ClauseModified` events in the same stream show the wording that applied at that moment. Each consent event also carries a `clauseHash` fingerprint of the exact wording the contributor saw.

Your technical team can also export a stream programmatically with any KurrentDB client.

## Keeping it trustworthy

The application can't alter history. Protecting the storage underneath it is up to your organisation:

- Restrict who can access the server and the KurrentDB volume.
- Keep regular backups in a location the CMP server can't modify.
- Don't delete or rewrite events. Consent records are generally kept to demonstrate compliance, even after an erasure request for other personal data. Confirm your retention policy with your data protection officer.
