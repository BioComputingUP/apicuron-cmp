import { createHash } from 'node:crypto';

/**
 * Fingerprint of the exact clause wording a user decided on. Stored in
 * consent events so it can later be shown which version of the clause text
 * (name + description) the decision applied to.
 */
export function clauseContentHash(name: string, description: string): string {
  return (
    'sha256:' +
    createHash('sha256')
      .update(JSON.stringify([name, description]))
      .digest('hex')
  );
}
