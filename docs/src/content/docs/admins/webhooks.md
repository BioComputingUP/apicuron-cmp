---
title: Manage webhooks
description: Connect APICURON and your other systems so they are notified when consent changes.
---

A **webhook** tells another system, such as APICURON or one of your own services, whenever a contributor grants or revokes consent. Only administrators can manage webhooks.

## Add a webhook

1. Open **Webhooks** and click **Add endpoint**.
2. Enter the **URL** the receiving system gave you, e.g. APICURON's endpoint.
3. Choose the **events**: *Consent granted* and *Consent revoked* are selected by default. Add clause events only if the receiver asks for them.
4. Optionally limit the webhook to specific **clauses**, e.g. only `share-with-apicuron` for APICURON.
5. Save. The dashboard shows the **signing secret once**. Copy it and send it to the receiving team over a secure channel (not plain email). They use it to verify that messages really come from your CMP.
6. Click **Send test** to check that the receiver answers.

## Delivery log

Each webhook has a **Deliveries** tab showing every attempt: the time, the event, the HTTP status, and whether it will be retried.

- Failed deliveries are retried automatically (11 attempts over about 24 hours).
- If a delivery is still failing after that, contact the receiving team. Once their endpoint works again, they can re-sync from the API.

## Rotate the secret

If a secret may have leaked, or a team member with access leaves, click **Rotate secret**. Then send the new secret to the receiving team. The old secret stops working right away.

## Disable or remove

- **Disable** pauses the endpoint while keeping its configuration: no new events are queued for it, and deliveries already queued wait until you enable it again.
- **Delete** removes the endpoint together with its delivery log. (The consent events themselves stay in the [audit trail](/admins/audit-trail/).)

## Connecting APICURON

Follow the step-by-step guide in [Integrating with APICURON](/partners/apicuron/).
