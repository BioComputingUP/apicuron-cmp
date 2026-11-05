---
title: Getting started
description: Sign in to the CMP dashboard and find your way around.
---

As a CMP administrator, you decide **what** your users are asked to consent to, keep an eye on their decisions, and connect APICURON and your other systems through webhooks.

## Signing in

Open the dashboard URL your technical team gave you, e.g. `https://cmp-admin.example.org`, and sign in with your username and password. Your session lasts 12 hours.

**First time?** If nobody has set up the CMP yet, the dashboard opens on an **Initial setup** page. The account you create there becomes the first administrator. Your technical team can also create accounts for you from the command line ([details](/partners/first-admin/)).

## The dashboard at a glance

| Page         | Use it to                                                                           |
| ------------ | ----------------------------------------------------------------------------------- |
| **Overview** | See every contributor's decisions. See [Review consent](/admins/consent-overview/). |
| **Clauses**  | Create, edit and delete consent clauses. See [Manage clauses](/admins/clauses/).    |
| **Users**    | Look up one contributor by ORCID iD.                                                |
| **Webhooks** | Connect APICURON and other systems. See [Manage webhooks](/admins/webhooks/).       |

## Your responsibilities

Your organisation is the **data controller** for the consent it collects. In practice, as an administrator you should:

- Write clauses that are specific, understandable and honest about what is shared, with whom and why.
- Make sure the website links to an up-to-date privacy policy.
- Keep the audit trail available. Never ask your technical team to delete events.
- React to withdrawals: confirm that the systems receiving webhooks stop processing the data.
