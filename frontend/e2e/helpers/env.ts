export function adminCredentials(): { email: string; password: string } {
  const email = process.env.E2E_ADMIN_EMAIL || process.env.ADMIN_EMAIL || '';
  const password = process.env.E2E_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || '';
  if (!email || !password) {
    throw new Error(
      'Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env (or E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD).'
    );
  }
  return { email, password };
}
