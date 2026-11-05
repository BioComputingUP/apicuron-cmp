import { validateAnswers } from './create-admin';

describe('create-admin validateAnswers', () => {
  const ok = {
    username: 'admin',
    password: 'secret1',
    passwordConfirmation: 'secret1',
  };
  it('accepts valid answers', () => expect(validateAnswers(ok)).toBeNull());
  it('rejects mismatched passwords', () =>
    expect(validateAnswers({ ...ok, passwordConfirmation: 'nope123' })).toMatch(
      /do not match/,
    ));
  it('rejects short usernames and passwords', () => {
    expect(validateAnswers({ ...ok, username: 'ab' })).toMatch(/username/);
    expect(
      validateAnswers({ ...ok, password: '123', passwordConfirmation: '123' }),
    ).toMatch(/password/);
  });
});
