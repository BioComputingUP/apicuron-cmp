---
title: Manage clauses
description: Create, edit and retire the consent clauses your users see.
---

A **clause** is one thing your users can agree to, for example sharing their curation activity with APICURON. The widget on your website shows one clause at a time, with **Grant** and **Revoke** buttons.

## Create a clause

On **Clauses**, click **New clause** and fill in:

| Field           | Guidance                                                                                                                                       |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Identifier**  | Short, lowercase, with dashes, e.g. `share-with-apicuron`. Your developers use it in the widget and the API, so it **can't be changed** later. |
| **Name**        | A short title users will recognise, e.g. _Share my curation activity with APICURON_.                                                           |
| **Description** | What is shared (e.g. ORCID iD and curation actions), with whom, for what purpose, and that consent can be withdrawn at any time.               |

Then give the identifier to your developers so they can [add the widget](/partners/embed-widget/).

### Writing a good description

- Use plain language, and avoid legal jargon where you can.
- Cover one purpose per clause. Don't bundle unrelated uses together.
- Name the recipient, e.g. _APICURON (apicuron.org), operated by …_.
- Say how to withdraw consent: _You can revoke your consent at any time on this page._

## Edit a clause

You can fix typos or clarify wording in the name or description.

:::caution[Changing the meaning]
If the change alters **what users agree to** (a new recipient, more data, a different purpose), create a **new clause** instead and ask users to consent again. Consent given to the old wording doesn't carry over to the new one.
:::

## Delete a clause

Deleting a clause hides it from the dashboard and the widget. It is a _soft delete_: the clause and every decision made on it stay in the [audit trail](/admins/audit-trail/). Before you delete a clause, make sure no page on your website still uses it.
