import { describe, expect, it } from 'vitest';
import { isStrongPassword } from '../../src/utils/password-policy';

describe('password policy', () => {
  it('accepts a strong password', () => {
    expect(isStrongPassword('CafePass1!')).toBe(true);
  });

  it('rejects short or incomplete passwords', () => {
    expect(isStrongPassword('short1!')).toBe(false);
    expect(isStrongPassword('alllowercase1!')).toBe(false);
    expect(isStrongPassword('ALLUPPERCASE1!')).toBe(false);
    expect(isStrongPassword('NoDigits!!')).toBe(false);
    expect(isStrongPassword('NoSpecial1')).toBe(false);
  });
});
