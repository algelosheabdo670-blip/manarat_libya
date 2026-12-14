/**
 * Phase 0 Dirty Dozen Security Verification Suite for Smart Store.
 * Evaluates structural invariants & RBAC gates matching firestore.rules.
 */

export interface SecurityContext {
  uid: string | null;
  email: string | null;
  emailVerified: boolean;
}

const EXCLUSIVE_ADMIN_EMAIL = 'abdoalgeloshe02@gmail.com';

export function isAdminContext(ctx: SecurityContext): boolean {
  if (!ctx.uid || !ctx.emailVerified || !ctx.email) return false;
  return ctx.email.trim().toLowerCase() === EXCLUSIVE_ADMIN_EMAIL;
}

export function validateFingerprintFormat(fp: string): boolean {
  return /^#[A-Z0-9]{2,5}-[0-9]{3,4}$/.test(fp);
}

export function validateStoreScopedMatch(storePrefix: string, productFingerprint: string): boolean {
  if (!validateFingerprintFormat(productFingerprint)) return false;
  const parsedPrefix = productFingerprint.slice(1).split('-')[0];
  return parsedPrefix === storePrefix;
}

export const dirtyDozenChecks = [
  {
    name: 'Blocks unverified email from admin privilege even with exclusive admin email',
    run: () => !isAdminContext({ uid: 'u1', email: 'abdoalgeloshe02@gmail.com', emailVerified: false }),
  },
  {
    name: 'Allows verified exclusive admin email',
    run: () => isAdminContext({ uid: 'u1b', email: 'abdoalgeloshe02@gmail.com', emailVerified: true }),
  },
  {
    name: 'Blocks revoked legacy emails from admin privilege',
    run: () =>
      !isAdminContext({ uid: 'u1c', email: 'fhffdanial@gmail.com', emailVerified: true }) &&
      !isAdminContext({ uid: 'u1d', email: 'algelosheabdo670@gmail.com', emailVerified: true }) &&
      !isAdminContext({ uid: 'u1e', email: 'smartstore.ly.support@gmail.com', emailVerified: true }),
  },
  {
    name: 'Blocks non-owner email from admin privilege',
    run: () => !isAdminContext({ uid: 'u2', email: 'merchant@example.com', emailVerified: true }),
  },
  {
    name: 'Rejects unverified context',
    run: () => !isAdminContext({ uid: 'u3', email: 'merchant@example.com', emailVerified: false }),
  },
  {
    name: 'Rejects cross-store fingerprint collision (#TR-101 inside #NR- store)',
    run: () => !validateStoreScopedMatch('NR', '#TR-101'),
  },
  {
    name: 'Accepts matching store-scoped fingerprint (#NR-101 inside #NR- store)',
    run: () => validateStoreScopedMatch('NR', '#NR-101'),
  },
];
