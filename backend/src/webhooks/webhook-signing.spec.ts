import { createHmac } from 'node:crypto';
import {
  generateWebhookSecret,
  signWebhookPayload,
  verifyWebhookSignature,
} from './webhook-signing';

describe('webhook signing', () => {
  it('signs `${timestamp}.${body}` with HMAC-SHA256', () => {
    const expected =
      'sha256=' +
      createHmac('sha256', 'secret').update('1700000000.{"a":1}').digest('hex');
    expect(signWebhookPayload('secret', 1700000000, '{"a":1}')).toBe(expected);
  });

  it('verifies valid signatures and rejects tampering', () => {
    const sig = signWebhookPayload('s', 1, 'body');
    expect(verifyWebhookSignature('s', 1, 'body', sig)).toBe(true);
    expect(verifyWebhookSignature('s', 1, 'body!', sig)).toBe(false);
    expect(verifyWebhookSignature('s', 2, 'body', sig)).toBe(false);
    expect(verifyWebhookSignature('other', 1, 'body', sig)).toBe(false);
    expect(verifyWebhookSignature('s', 1, 'body', 'sha256=short')).toBe(false);
  });

  it('generates distinct, prefixed secrets', () => {
    const a = generateWebhookSecret();
    expect(a).toMatch(/^whsec_[A-Za-z0-9_-]{43}$/);
    expect(generateWebhookSecret()).not.toBe(a);
  });
});
