# Smart Store — Security Invariants & Dirty Dozen Verification

## 1. Data Invariants
1. **Unique Store Prefix**: A `/fingerprintPrefixes/{prefix}` document cannot be created if it already exists, and its `storeId` must belong to `request.auth.uid`.
2. **Unique Global Fingerprint**: A `/fingerprints/{fingerprintKey}` document cannot be created if it already exists, must match the parent store's `prefix`, and must match `^#[A-Z0-9]{2,5}-[0-9]{3,4}$`.
3. **Immutable Cloud Vault (`immutable_stores_vault`) & Zero Store Deletion**: Every commercial store record in `/immutable_stores_vault/{emailKey}` and `/stores/{storeId}` has `allow delete: if false`. Stores can only be suspended (`banned: true, verified: false`) by verified admin `abdoalgeloshe02@gmail.com`.
4. **PII & Order Isolation**: Orders (containing `customerName`, `customerPhone`, `city`), `/immutable_stores_vault/{emailKey}`, and `/users/{userId}` are strictly readable only by the owning merchant or verified single admin `abdoalgeloshe02@gmail.com`.
5. **Exclusive Single-Email Admin**: Only `request.auth.token.email.lower() == 'abdoalgeloshe02@gmail.com' && request.auth.token.email_verified == true` has `isAdmin()` privileges to verify/ban commercial stores, manage Top 5 featured stores, review `admin_notifications`, and moderate `product_reports`.
6. **Plan & Verification Self-Upgrade Prevention**: Non-admin merchants cannot set `verified: true`, `status: 'approved' | 'active'`, `banned: false` (once banned), or `plan` beyond `'free_trial'`.
7. **Atomic Stock Decrement & Community 3-Report Auto-Hide**: Shoppers can only atomically decrement `stockQuantity` (strictly `< existing().stockQuantity` and `>= 0`) or increment `reportsCount` by `+1` (auto-setting `hidden: true` at `>= 3`).

## 2. The "Dirty Dozen" Attack Payloads
1. **Identity Spoofing on Store Create**: `{ id: 's1', ownerId: 'other_uid', ... }` -> DENIED (`ownerId != request.auth.uid`).
2. **Prefix Hijacking**: Creating `/fingerprintPrefixes/NR` when `/stores/s1` belongs to another user -> DENIED (`get(/stores/s1).data.ownerId != request.auth.uid`).
3. **Fingerprint Collision Overwrite**: Updating `/fingerprints/NR-101` to point to another store -> DENIED (`allow update: if false`).
4. **Physical Store Deletion Attack**: Deleting `/immutable_stores_vault/{emailKey}` or `/stores/{storeId}` even with admin credentials -> DENIED (`allow delete: if false`).
5. **Catalog Limit Bypass**: Creating a product when `store.productCount >= 1000` -> DENIED (`parentStore.productCount < 1000`).
6. **Orphan Product Without Fingerprint Lock**: Creating `/stores/s1/products/p1` without atomically creating `/fingerprints/NR-101` -> DENIED (`existsAfter(/fingerprints/NR-101)` required).
7. **Shadow Field Injection**: Creating a product or store with `{ ..., isAdminApproved: true }` -> DENIED (`keys().hasOnly(...)`).
8. **Self-Unban / Self-Verify Escalation**: Banned commercial store owner attempting to set `banned: false` or `verified: true` in `/immutable_stores_vault` or `/stores` -> DENIED (`affectedKeys().hasOnly(...)` & `existing().banned != true`).
9. **Legacy/Spoofed Admin Bypass**: Token with old email (`fhffdanial@gmail.com`, `algelosheabdo670@gmail.com`) or `abdoalgeloshe02@gmail.com` with `email_verified: false` -> DENIED (`isAdmin()` requires verified `abdoalgeloshe02@gmail.com`).
10. **Blanket List Query Scraping**: Listing `/immutable_stores_vault`, `/stores`, `/product_reports`, or `/admin_notifications` without admin or matching owner filter -> DENIED.
11. **Terminal Order Tampering**: Non-admin updating an order whose status is already `'delivered'` or `'cancelled'` -> DENIED (terminal state lock).
12. **Client Timestamp Forgery**: Creating a vault/order/report/notification document with `createdAt` set to a past client date instead of `request.time` -> DENIED (`incoming().createdAt == request.time`).
