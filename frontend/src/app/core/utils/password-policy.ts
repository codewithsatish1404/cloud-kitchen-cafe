export const PASSWORD_POLICY_MESSAGE =
  'Password must be 8–128 characters and include uppercase, lowercase, a number, and a special character.';

const POLICY = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,128}$/;

export function isStrongPassword(password: string): boolean {
  return password.length >= 8 && password.length <= 128 && POLICY.test(password);
}
