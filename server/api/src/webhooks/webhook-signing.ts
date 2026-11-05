import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const SIGNATURE_HEADER = 'X-CMP-Signature';
export const TIMESTAMP_HEADER = 'X-CMP-Timestamp';
export const EVENT_HEADER = 'X-CMP-Event';
export const DELIVERY_HEADER = 'X-CMP-Delivery';

/** Generates a new webhook signing secret. */
export function generateWebhookSecret(): string {
  return 'whsec_' + randomBytes(32).toString('base64url');
}

/**
 * Signature = "sha256=" + hex(HMAC-SHA256(secret, `${timestamp}.${body}`)).
 * Including the timestamp lets receivers reject replayed requests.
 */
export function signWebhookPayload(
  secret: string,
  timestamp: number,
  body: string,
): string {
  return (
    'sha256=' +
    createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex')
  );
}

/** Reference verification, mirrored in the documentation examples. */
export function verifyWebhookSignature(
  secret: string,
  timestamp: number,
  body: string,
  signature: string,
): boolean {
  const expected = Buffer.from(signWebhookPayload(secret, timestamp, body));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
