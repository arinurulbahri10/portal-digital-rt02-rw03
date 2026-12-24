# Hybrid Role & Access Model — Portal Digital RT 02 RW 03

Status: approved design direction; implementation is staged in this draft PR.
Scope: application authorization and staff account lifecycle only.

## Non-negotiable safety boundaries

- No direct changes to the connected production Supabase project from this branch.
- No account deletion, password reset, role reassignment, activation/deactivation, resident-data edits, payment edits, or cash-ledger edits as part of preparation.
- No changes to `main`, deployment configuration, or production secrets.
- Database changes must be delivered as reviewed migrations in this PR and applied only after explicit approval.
- Existing users must retain a safe, least-privilege path during rollout; unknown or unmapped roles fail closed.

## Approved model: hybrid

Each staff account receives:
1. One base role in `user_roles`.
2. Optional per-account permission overrides for exceptional duties.
3. An independent active/inactive account state.

Effective permissions are calculated as:
- inactive account: no application access;
- active account: base-role permissions plus explicit grants;
- explicit denies take precedence over grants;
- protected Super Admin capabilities cannot be granted through an override;
- the UI is not an authorization boundary: every sensitive operation must also be enforced by PostgreSQL RLS/RPC or a trusted Edge Function.

## Base roles

| System role | Intended holder | Responsibility |
|---|---|---|
| `super_admin` | Super Admin | System configuration, staff account lifecycle, role/override administration, security and protected settings |
| `ketua_rt` | Ketua RT | Oversight, review of administration and finance, access to operational summaries and published reports |
| `bendahara` | Bendahara | Dues periods and billing operations, payment recording, cash transactions, reconciliation and financial reports |
| `sekretaris` | Sekretaris | Household administration, resident records, announcements and administrative documentation |
| `admin_petugas` | Other appointed staff | Only the menus and actions explicitly assigned by the Super Admin |

The office/title in `susunan_pengurus_rt` remains organizational data. It must not be treated as the authorization source by itself.

## Initial permission matrix

Legend: **Manage** = create/update the named operational data; **Read** = view only; **Override** = only when an explicit per-account grant exists; **—** = no access.

| Capability | Super Admin | Ketua RT | Bendahara | Sekretaris | Admin/Petugas |
|---|---|---|---|---|---|
| Dashboard and operational summaries | Manage | Read | Read | Read | Override |
| Household/resident data | Manage | Read | Read | Manage | Override |
| Dues types and billing periods | Manage | Read | Manage | Read | Override |
| Record/review payments | Manage | Read | Manage | Read | Override |
| Cash book and categories | Manage | Read | Manage transactions; no category administration | Read | Override |
| Financial reports | Publish/manage | Read/review | Prepare/read | Read | Override |
| Announcements | Manage | Review/publish | Read | Manage | Override |
| RT settings and officer roster | Manage | Read | Read | Maintain administrative draft only | — |
| Staff accounts, roles and permission overrides | Manage | — | — | — | — |
| Audit/security administration | Manage | Read relevant audit summaries | Read relevant finance history | Read relevant admin history | — |

This is the proposed baseline for implementation and must be verified against every existing menu, action, RPC, Edge Function and RLS policy before it is enabled.

## Account lifecycle rules

- Active/inactive is separate from a person's office/title and separate from permission overrides.
- Disabling a staff account must block future sign-in and sensitive operations; the rollout must also account for already-issued JWT/session validity.
- A Super Admin cannot accidentally disable or remove the final active Super Admin.
- Reactivation restores the account's configured base role and overrides; it must not silently elevate permissions.
- Account list status must be sourced from trusted Auth/account state, not a client-editable profile field.

## Required implementation stages

1. Inventory all current role checks in React, SQL functions, RLS policies, Edge Functions and Auth account management.
2. Introduce typed role and permission identifiers with deny-by-default evaluation.
3. Add database structures and secure RPCs for base roles, active status and per-account overrides.
4. Migrate existing accounts conservatively: preserve the current Super Admin; map other accounts only after identity/office matching is verified. Do not infer roles solely from display names.
5. Enforce permissions server-side for each sensitive table/action; review SECURITY DEFINER functions, grants and search_path.
6. Update account management UI to assign role, active state and overrides with confirmation and audit logging.
7. Update the Peran & Akses page to show the effective role and permissions for the signed-in user.
8. Add automated tests for allowed and denied operations, inactive accounts, override precedence, self-escalation, and final-Super-Admin protection.
9. Validate migrations on an isolated/test database, run Supabase security advisors, build and CI, then review preview.
10. Obtain explicit approval before any production migration, account changes, merge or deployment.

## Acceptance criteria

- Every protected action is denied by default unless explicitly allowed by the effective permission set.
- A user cannot grant or modify their own role/overrides or activate their own account.
- A normal staff account cannot access Super Admin account-management operations.
- A denied override always wins over a base-role grant.
- Inactive accounts cannot perform application operations, including through direct API/RPC calls.
- Role changes, overrides, activation and deactivation are auditable.
- Existing dues, payments, cash transactions and household records remain unchanged.
- No production database change occurs as part of this PR's review phase.

## Current audit observations

- The current frontend role type is limited to `super_admin | admin`.
- The current `get_my_role()` RPC collapses all staff into `admin`.
- `private.is_admin()` checks only `super_admin`; `private.is_staff()` checks `super_admin` and `admin`.
- `user_roles` has no RLS policies in the inspected production schema; this must be corrected with carefully scoped policies/RPCs rather than broad authenticated access.
- The current staff-account UI only exposes Admin creation/activation and does not yet model role-specific permissions.
- The production audit is read-only. These observations are a starting inventory, not authorization to modify production data.


## Additional read-only audit: deployed account-management functions

Two active Edge Functions were found in the connected Supabase project:

- `manage-rt-staff` (active, version 6): checks `get_my_role() === 'super_admin'`; creates every new account with legacy role `admin`; lists account active state from Auth `banned_until`; disables/enables using Auth ban duration; only allows changes to target accounts whose role is `admin`.
- `admin-users` (active, version 2): also checks Super Admin; creates legacy `admin` roles; its disable path deletes the `user_roles` row, while its enable path recreates it.

These are two different account lifecycle implementations. They must be consolidated into one canonical, audited workflow before role migration. The current frontend calls `manage-rt-staff`; do not deploy or call the legacy `admin-users` function as part of the new design.

The deployed source of `manage-rt-staff` v6 has now been captured in `supabase/functions/manage-rt-staff/index.ts` on this PR branch as a source-control baseline. The deployed `admin-users` v2 source is archived at `docs/security/edge-function-snapshots/admin-users-v2.ts` for audit only and must not be deployed. The captured `manage-rt-staff` source is not yet approved for redeployment: it still creates legacy `admin` roles and relies on `get_my_role()` rather than the hybrid permission model. Refactoring, tests and review are required first. No Edge Function was changed or deployed in Supabase.

## Migration prerequisites

- Confirm the canonical Edge Function source path and deployment workflow.
- Confirm all active accounts, their last sign-in, Auth ban state, profile identity, and existing role rows before mapping.
- Decide the canonical representation for active state; do not mix Auth ban state with deleting role rows.
- Add audit logging for role, override and account-state changes.
- Review all existing SQL functions and RLS dependencies before changing `private.is_staff()`, `private.is_admin()` or `get_my_role()`.
- Preserve backward compatibility until all callers have been migrated and verified.


## Account reconciliation snapshot (read-only)

Auth/profile and active officer-roster records were compared on 2026-12-24:

| Account profile | Current role | Auth state | Active officer roster |
|---|---|---|---|
| Administrator RT 02 RW 03 | `super_admin` | Confirmed, not banned/deleted | Super Admin account |
| Dede Kurniawan | `admin` | Confirmed, not banned/deleted | Ketua RT — active |
| Melisa Safitri | `admin` | Confirmed, not banned/deleted | **Bendahara — active**; user confirmed Melisa Safitri and Melisa Sapitri are the same person (name spelling changed) |
| Yusup Sarnubi | `admin` | Confirmed, not banned/deleted | Sekretaris — active |

All four Auth accounts had a recorded sign-in on 2026-12-23 or 2026-12-24. This indicates recent account use, not proof of current appointment or work activity.

**Identity reconciliation confirmed by the user on 2026-12-24:** Melisa Safitri (Auth/profile) and Melisa Sapitri (active officer roster) are the same person; the name spelling changed. The intended account-to-office mapping for the implementation plan is therefore `Melisa Safitri` → `bendahara`. This confirmation updates the design/reconciliation record only; no production role or account status was changed.


## Source-control recovery and next security work

- [x] Capture deployed `manage-rt-staff` v6 source in the PR branch at `supabase/functions/manage-rt-staff/index.ts`.
- [x] Archive deployed `admin-users` v2 at `docs/security/edge-function-snapshots/admin-users-v2.ts`; this is reference-only and not a deployable source.
- [ ] Refactor the canonical staff function to authorize each operation through trusted server-side permissions, validate target-account protections, and write audit events.
- [ ] Replace mixed Auth-ban / role-row-deletion active-state handling with one canonical lifecycle model.
- [ ] Confirm and test how active sessions/JWTs are invalidated for inactive accounts.
- [ ] Inventory all frontend role consumers and SQL/RLS/RPC dependencies before changing role helpers.


## Frontend authorization inventory (read-only, main branch)

The initial frontend trace confirms the current role model is still a two-state model:

- `src/hooks/usePortalDataLoader.ts` calls `get_my_role()`, casts the result to the legacy `Role` type, and signs the user out if the RPC returns an error or an empty role. There is no structured active-state or per-account override payload in this loader.
- `src/App.tsx` uses direct checks such as `role === "super_admin"` to gate category management, payment cancellation, settings account management and exceptions. Several other operational controls are shown to any non-null role, so UI visibility is not a complete role matrix.
- `src/components/AccountAccessPage.tsx` currently labels every non-Super-Admin account as "Admin / Petugas" and displays a generic active pill; it does not render a real effective permission set or independently sourced active state.
- `src/components/PortalSidebar.tsx` only applies a special visibility check to the Pengecualian Iuran menu; the remaining menu list is not filtered by role-specific permissions.
- `src/hooks/useAdminAccountManagement.ts` delegates staff management to service functions and only has a client-side `role === "super_admin"` guard. The Edge Function must remain the actual authorization boundary.
- `src/hooks/useAuthSession.ts` manages authentication/session identity and display name; it does not resolve the authorization role.

This is a partial frontend inventory only. The remaining operational components, service functions, SQL migrations, RPCs, RLS policies and grants must be enumerated before implementation can be considered complete. No application code was changed in this inventory step.


## Permission resolver hardening (PR branch only)

The UI permission resolver now accepts an explicit `isActive` input and returns an empty permission set for inactive accounts or unknown roles. It applies explicit denies after base-role permissions and grants, so deny precedence is consistent for every role. Protected capabilities remain non-grantable through per-account overrides. This is presentation logic only; server-side enforcement remains mandatory, and current application callers have not yet been migrated to consume this resolver.


## Database authorization inventory — production schema snapshot (read-only, 2026-12-24)

### RLS coverage

All 17 inspected application tables in `public` have RLS enabled. Policy counts:

| Table | Policies | Current high-level rule |
|---|---:|---|
| `audit_logs` | 2 | Super Admin insert/view |
| `jenis_iuran` | 4 | Staff read; Super Admin manage |
| `kategori_kas` | 4 | Staff read; Super Admin manage |
| `keluarga` | 2 | Staff read; Super Admin manage |
| `pembayaran_iuran` | 1 | Staff read |
| `pembayaran_iuran_batch` | 1 | Staff read |
| `pembayaran_iuran_batch_detail` | 1 | Staff read |
| `pengaturan_rt` | 3 | Staff read; Super Admin write |
| `pengecualian_iuran_kk` | 3 | Super Admin read/insert/update |
| `pengumuman_rt` | 4 | Staff read/insert/update/delete |
| `periode_iuran` | 3 | Staff create/read; draft update |
| `periode_iuran_penerima` | 3 | Staff read; recipient changes limited to draft |
| `profiles` | 3 | Super Admin read/manage under current policies |
| `riwayat_pengecualian_iuran_kk` | 1 | Super Admin read |
| `susunan_pengurus_rt` | 3 | Staff read; Super Admin write |
| `tagihan_iuran` | 1 | Staff read |
| `transaksi_kas` | 1 | Staff read |

**Critical gap:** `user_roles` has RLS enabled but zero policies. The inspected grants show `service_role` access only (no direct `authenticated` table grants), so do not solve this by adding broad client-side read/write policies. The future design should expose only narrowly scoped, authenticated self-role/effective-permission reads and trusted admin mutations through server-controlled functions.

### Current role helpers and enforcement limitations

- `private.is_admin()` returns true only when the current user's `user_roles.role = 'super_admin'`.
- `private.is_staff()` returns true for `super_admin` and legacy `admin`; it does not distinguish Ketua RT, Bendahara, Sekretaris or Admin/Petugas.
- Neither helper checks an independent active flag or permission overrides. They are therefore not sufficient for the approved hybrid model.
- `public.get_my_role()` returns only `super_admin`, `admin` or NULL. This is the compatibility boundary that must be migrated carefully after all callers are inventoried.
- Existing RLS policies largely use the broad `is_staff()` predicate. In particular, staff currently share access to household reads, dues period creation/closing, payment recording, cash transaction recording and announcement mutations. This is materially broader than the proposed role matrix.
- Existing `SECURITY DEFINER` routines for billing, payment recording, cash transactions and period closing call `is_staff()`; payment/cash cancellation, exceptions and household deletion call `is_admin()`. These checks must be replaced with action-specific permission checks, not a blanket new `is_staff()`.
- `private.hapus_keluarga` explicitly checks the Super Admin role before deletion. Preserve this stronger restriction unless a separately approved policy says otherwise.
- All inspected public wrapper RPCs are non-`SECURITY DEFINER` SQL wrappers delegating to private routines. Several wrappers are executable by `authenticated`; one-argument overloads of batch payment creation/cancellation were only granted to postgres in the inspected ACL snapshot. Preserve and test overload-level grants individually.
- The current helpers query role rows only. Auth ban state is managed separately by `manage-rt-staff`; session/JWT invalidation and already-issued access must be tested before defining inactive-account guarantees.

### Source-of-truth and migration gap

Supabase reports 21 applied project migrations, from `20261129000241` through `20261215161526`. The expected `supabase/migrations/*.sql` files were not found at the expected paths in the GitHub `main` branch. Therefore, migration history is not currently recoverable from those repository paths. Before adding any new migration, the team must establish a canonical migration baseline/source path from the existing deployed schema/history; do not fabricate or replay old migrations based only on migration names.

### Implementation decisions required by this audit

1. Build a permission-to-operation matrix for every RLS policy, RPC, Edge Function and UI action.
2. Design one trusted database permission resolver that checks active state, base role, overrides and deny precedence. Keep it in a non-exposed schema and tightly scope EXECUTE grants.
3. Migrate policies and `SECURITY DEFINER` functions to action-specific permission keys, including explicit deny handling.
4. Preserve existing data and compatibility while the frontend transitions from `get_my_role()` to a structured effective-access response.
5. Reconcile the migration baseline and test on an isolated non-production database before any production deployment.

No SQL, RLS policy, grant, function, table, account or data was changed in this audit.


## Runtime override input hardening

The UI resolver now validates override records at runtime against the known permission catalog and the allowed `grant | deny` effects before applying them. Unknown permission identifiers and malformed effects are ignored. This protects UI state from malformed persisted/API data; it does not replace server-side schema validation and authorization.


## Permission-to-operation matrix — implementation baseline (PR #106)

This matrix translates the approved role direction and the read-only database inventory into permission keys. It is a design/control map, not a claim that production enforcement has already changed. Existing broad `is_staff()` policies and routines remain in place until reviewed migrations are prepared and approved.

| Domain / data surface | Read operations | Mutating operations | Protected boundary / notes |
|---|---|---|---|
| Dashboard and operational summaries | `dashboard.read` | None; dashboard aggregates must not mutate source records | Aggregate access must not bypass source-table RLS or expose data beyond the user's permitted domains. |
| `keluarga` | `families.read` | Create/update: `families.manage`; delete remains Super Admin-only pending separate approval | Preserve the existing stronger `private.hapus_keluarga` Super Admin restriction. |
| `jenis_iuran`, `periode_iuran`, `periode_iuran_penerima`, `tagihan_iuran` | `dues.read` | Type/period/recipient/billing lifecycle: `dues.manage` | Publishing/closing a period must be separately checked at the trusted RPC boundary; never rely on a hidden UI button. |
| `pembayaran_iuran`, `pembayaran_iuran_batch`, `pembayaran_iuran_batch_detail` | `payments.read` | Record/allocate payment: `payments.manage`; cancellation/reversal remains protected and must be explicitly mapped before implementation | Validate every RPC overload and its EXECUTE grants individually. Do not broaden authenticated grants. |
| `transaksi_kas`, cash-book views | `cash.read` | Record income/expense: `cash.manage` | Cash transaction cancellation/reversal must have its own explicit policy decision; current audit found stronger Super Admin checks for cancellation. |
| `kategori_kas` | `cash.read` | Category create/update/delete: `cash.categories.manage` | Keep category administration Super Admin-only; never imply `cash.manage` includes category administration. |
| Financial report views / export | `reports.read` | Publish official report: `reports.publish` | Export must respect the same row/data permissions as the underlying report. |
| `pengumuman_rt` | `announcements.read` | Create/edit/delete: `announcements.manage` | Ketua RT review/publish flow must be specified before splitting review from authoring; do not infer this from a menu label. |
| `pengaturan_rt` | `settings.read` | System settings: `settings.manage` | The proposed Secretary draft-maintenance workflow is not yet a separate permission; keep writes denied until an explicit workflow is defined. |
| `susunan_pengurus_rt` | `settings.read` (read-only) | Officer roster maintenance: `officers.manage` | Keep distinct from account roles and permissions. Roster title is not an authorization source. |
| `pengecualian_iuran_kk`, `riwayat_pengecualian_iuran_kk` | Read and mutate: `exceptions.manage` | Same | Existing policy is Super Admin-only; preserve that restriction unless a separate approval changes it. |
| `profiles`, `user_roles`, staff Auth lifecycle | Self identity/effective-access response only, through a narrowly scoped trusted endpoint | Create/update/deactivate staff and role/override changes: `staff.manage` and `access.manage` as applicable | No broad direct authenticated table access. Prevent self-escalation and protect the final active Super Admin. |
| `audit_logs` | `audit.read` scoped by domain/role | Audit event writes only from trusted server/database code | Clients must not be able to forge or edit audit history. |

### Existing broad policy/function families that require conversion

The current deployed inventory identifies these broad enforcement surfaces. Exact policy and routine names must be taken from the canonical migration/schema baseline before writing SQL; this document intentionally does not invent object names.

- Table RLS policies using `private.is_staff()`: replace with domain/action-specific permission predicates for read, insert, update and delete.
- Billing-period and recipient SECURITY DEFINER routines: require `dues.manage` at the routine boundary, including publish/close transitions.
- Payment-recording routines: require `payments.manage`; cancellation/reversal must retain its stronger protection until a separately approved permission is defined.
- Cash-recording routines: require `cash.manage`; category administration requires `cash.categories.manage`; cancellation/reversal remains separately protected.
- Announcement mutation policies/routines: require `announcements.manage`; read remains `announcements.read`.
- Household mutation: require `families.manage` for approved create/update paths; deletion remains Super Admin-only.
- Exception mutation and audit access: preserve current Super Admin-only enforcement pending an explicit policy decision for narrower roles.
- Staff management Edge Function: authorize every operation server-side; role and override writes must not trust client-supplied actor identity or permissions.

### Rollout guardrails

1. Do not replace `private.is_staff()` globally with a single generic permission check. Each policy and SECURITY DEFINER routine must name the exact operation permission it requires.
2. Keep unknown roles, missing permission rows, malformed overrides, inactive accounts and unresolved legacy identities denied by default.
3. Preserve current stronger restrictions for household deletion, exceptions, payment/cash cancellation and protected account administration until an explicit matrix decision is recorded.
4. Do not create authenticated CRUD policies on `user_roles`. Expose only a self-scoped effective-access read and trusted Super Admin mutation operations.
5. Before SQL implementation, capture exact policy/function signatures, overload grants, views and dependencies from the canonical deployed schema and replay the migration on an isolated database.
6. Test direct table requests and direct RPC/Edge Function calls for both allow and deny cases; a hidden frontend control is not a security test.

**Stage status:** permission-to-operation design baseline documented. Exact deployed object-to-permission mapping and SQL implementation remain pending canonical schema recovery. No production schema or data was modified.


## Role-baseline safety adjustment

The typed UI baseline deliberately keeps `ketua_rt` announcement access at `announcements.read` only for now. The role description calls for review/oversight, while the current `announcements.manage` key represents broad create/update/delete access and does not distinguish review or publication. Granting that broad key would exceed the clearly defined scope. A separate review/publish permission and workflow must be specified before Ketua RT receives any announcement mutation capability. This is a conservative UI baseline only; database enforcement remains unchanged.


## Canonical deployed schema inventory — follow-up read-only snapshot (2026-12-24)

### Migration ledger recovered from Supabase

The connected project migration ledger is readable and contains 21 applied migrations. This confirms the applied version history, but it does **not** provide the original SQL source files. The Git repository still lacks the matching historical migration files, so the ledger alone is not a reproducible source baseline.

| Version | Applied migration |
|---|---|
| `20261129000241` | `add_authenticated_current_user_role_rpc` |
| `20261129010239` | `add_super_admin_delete_keluarga_rpc` |
| `20261129022931` | `create_kk_iuran_exemptions` |
| `20261129082321` | `add_multi_invoice_payment_receipts` |
| `20261129082345` | `add_secure_multi_invoice_payment_rpc` |
| `20261129094327` | `atomic_rt_settings_and_officers_save` |
| `20261129094946` | `seed_social_and_expense_cash_categories` |
| `20261129095546` | `strengthen_cash_transaction_validation` |
| `20261129100501` | `validate_official_dues_periods_from_2027` |
| `20261129101025` | `enforce_cash_transaction_start_date` |
| `20261129101502` | `allow_staff_read_fee_types_and_households` |
| `20261129101525` | `move_batch_payment_definer_to_private_schema` |
| `20261129102148` | `secure_batch_payment_cancellation_flow` |
| `20261129102204` | `include_batch_payments_in_single_payment_validation` |
| `20261201231407` | `restrict_announcement_access_to_staff` |
| `20261205085044` | `allow_december_2026_test_period` |
| `20261205122959` | `revoke_unneeded_anon_table_access` |
| `20261215160828` | `jenis_iuran_kategori_kas_and_batch_cash_mapping` |
| `20261215160903` | `route_single_iuran_payments_to_selected_cash_category` |
| `20261215161244` | `ensure_batch_payment_cash_category_idempotency` |
| `20261215161526` | `allow_batch_cash_transactions_per_category` |

### Confirmed schema blockers before introducing role values

- `public.user_roles.role` currently has a CHECK constraint allowing only `super_admin` and legacy `admin`. The four role values `ketua_rt`, `bendahara`, `sekretaris` and `admin_petugas` cannot be written until a reviewed migration changes this constraint.
- `public.user_roles` currently contains only `id`, `user_id`, `role`, `created_at`; there is no active-state column or permission-override storage.
- `public.user_roles` has RLS enabled, zero policies, and the inspected grants showed no direct authenticated table access. Keep that default-deny boundary; use narrowly scoped trusted functions rather than broad table grants.
- `private.is_staff()` still returns true for `super_admin` and legacy `admin`; `private.is_admin()` still checks only `super_admin`. `public.get_my_role()` still exposes the legacy two-value result.
- The deployed schema contains the existing public views `buku_kas`, `ringkasan_bulanan_kas`, `ringkasan_kategori_kas`, `ringkasan_saldo_kas` and `ringkasan_tahunan_kas`. Any future report permissions must preserve their underlying RLS behavior and avoid unintended data exposure.

### Security-definer routines and overload-specific grants

Read-only catalog inspection confirmed the following sensitive routines in `private` use `SECURITY DEFINER` and an empty `search_path`. Their current internal checks are not yet role-specific:

| Routine | Current guard / behavior | Implementation treatment |
|---|---|---|
| `buat_tagihan_iuran(bigint)` | `private.is_staff()` | Require `dues.manage` |
| `tutup_periode_iuran(bigint)` | `private.is_staff()` | Require `dues.manage` |
| `catat_pembayaran_iuran(...)` | `private.is_staff()` | Require `payments.manage` |
| `catat_pembayaran_iuran_batch(jsonb,text,text,date)` | `private.is_staff()` | Require `payments.manage` |
| `catat_pembayaran_iuran_batch(jsonb,text,text)` | Delegates to four-argument overload | Preserve wrapper behavior and independently test EXECUTE grants |
| `catat_transaksi_kas(...)` | `private.is_staff()`; additionally restricts saldo awal to Super Admin | Require `cash.manage`; preserve stricter saldo-awal rule |
| `batalkan_pembayaran_iuran(bigint)` | `private.is_admin()` | Preserve Super Admin-only cancellation |
| `batalkan_pembayaran_iuran_batch(bigint)` and `(...,text)` | `private.is_admin()` | Preserve Super Admin-only cancellation and reason/audit behavior |
| `batalkan_transaksi_kas(bigint)` | `private.is_admin()` | Preserve Super Admin-only cancellation |
| `hapus_keluarga(uuid)` | Explicit direct Super Admin role check | Preserve Super Admin-only deletion |
| `catat_riwayat_pengecualian_iuran_kk()` | `private.is_admin()` | Preserve Super Admin-only exception history mutation |
| `is_admin()`, `is_staff()` | Legacy role predicates | Replace only after all dependencies are migrated |

Overload-specific ACL observations are important: the three-argument public batch-payment wrapper and the one-argument public batch-cancellation wrapper currently show postgres-only EXECUTE; their four-/two-argument counterparts show authenticated EXECUTE. Preserve these distinctions until client call sites and intended access are verified. Do not grant all overloads uniformly.

### Operational risk findings

1. The current generic staff predicate grants the same access to operationally distinct roles for billing, payment recording, cash recording and period closing. Role migration must update the RLS policies and SECURITY DEFINER routine guards together.
2. Payment and cash cancellation intentionally remain Super Admin-only. Do not accidentally include them under `payments.manage` or `cash.manage`.
3. `private.hapus_keluarga` independently checks the Super Admin role rather than relying only on `is_admin()`; preserve this check during refactoring.
4. Trigger functions that synchronize payments and cash transactions are SECURITY DEFINER automation, not user entry points. Do not attach a staff permission check to a trigger that could break legitimate database-side synchronization; instead secure the initiating RPC and test the trigger side effects.
5. Current migration history is available only as applied version/name metadata through the connected project. Exact original SQL still must be recovered from source control, backups, or an approved schema export before creating a canonical baseline. Do not synthesize historical migration files.

**Stage status:** applied migration ledger, current role constraint, missing active/override storage, critical SECURITY DEFINER routines, and overload grant differences have been confirmed by read-only catalog inspection. No production DDL, DML, grants, policies, functions, accounts or data were changed.


## Trigger dependency inventory and regression requirements

Read-only trigger inspection found these enabled application triggers on `public` tables:

| Table | Trigger | Function | Security implication |
|---|---|---|---|
| `pembayaran_iuran` | `trg_pembayaran_ke_buku_kas` | `private.sinkron_pembayaran_ke_buku_kas()` | Payment insert creates the corresponding cash-ledger entry automatically. |
| `pembayaran_iuran` | `trg_sinkron_pembatalan_pembayaran_kas` | `private.sinkron_pembatalan_pembayaran_kas()` | Payment cancellation synchronizes the linked cash transaction. |
| `pembayaran_iuran_batch` | `trg_pembayaran_batch_ke_buku_kas` | `private.sinkron_pembayaran_batch_ke_buku_kas()` | Batch payment workflow owns creation of categorized cash entries; trigger is currently a no-op placeholder. |
| `pembayaran_iuran_batch` | `trg_pembatalan_pembayaran_batch_ke_kas` | `private.sinkron_pembatalan_pembayaran_batch_ke_kas()` | Batch cancellation synchronizes linked cash transactions. |
| `pengecualian_iuran_kk` | `trg_catat_riwayat_pengecualian_iuran_kk` | `private.catat_riwayat_pengecualian_iuran_kk()` | Exception insert/update writes immutable-style history and currently requires Super Admin. |
| `periode_iuran` | `trg_kunci_nominal_periode` | `private.kunci_nominal_periode()` | Protects period nominal/status transitions; must remain intact during role changes. |
| `periode_iuran` | `trg_pastikan_periode_draft` | `private.pastikan_periode_draft()` | Forces new periods into draft state. |
| `periode_iuran_penerima` | `trg_jaga_penerima_periode` | `private.jaga_penerima_periode()` | Protects recipient changes based on period lifecycle. |
| `pengaturan_rt`, `susunan_pengurus_rt` | `trg_updated_*` | `private.catat_perubahan_pengaturan_rt()` | Maintains update metadata and must not be mistaken for the authorization guard. |
| Several tables | `set_*_updated_at` | `private.set_updated_at()` | Timestamp maintenance only. |
| `kategori_kas` | `trg_lindungi_kategori_kas` | `private.lindungi_kategori_kas()` | Preserves protected cash-category invariants. |
| `transaksi_kas` | `trg_validasi_kategori_transaksi_kas` | `private.validasi_kategori_transaksi_kas()` | Validates category/type consistency and active category state. |

### Required regression tests before any authorization migration

- Payment insert still creates exactly the corresponding cash entry; batch payment still creates category-grouped cash entries.
- Payment and batch cancellation remain Super Admin-only and correctly synchronize linked cash entries; unauthorized attempts leave both payment and cash records unchanged.
- Cash transaction creation requires `cash.manage`; saldo awal remains Super Admin-only; category protection and automatic payment-category mapping remain unchanged.
- Billing creation and period closing require `dues.manage`; only draft recipient edits remain possible; published/closed period invariants and nominal locking remain intact.
- Exception history trigger remains protected and records the correct actor; no direct client path can forge history.
- New role values are rejected before the reviewed role-constraint migration and accepted only after it; unmapped legacy accounts remain denied during transition.
- Every public RPC overload is tested independently for intended EXECUTE permissions, including the currently restricted batch-payment/cancellation overloads.
- Tests include direct PostgREST table operations and direct RPC invocation, not only frontend button visibility.

**Stage status:** trigger dependencies and critical regression cases are now documented. No trigger, function, policy, grant or data was modified.


## Canonical deployed-schema baseline — read-only capture (2026-12-25)

### Source-control reconciliation

- The GitHub `main` tree at merge base `ed321cedd32d6de47b2b9042521afcc64ca53947` has no `supabase/` directory at all. This is stronger than a missing `supabase/migrations` subdirectory.
- The PR branch currently contains only `supabase/functions/manage-rt-staff/index.ts` under `supabase/`; it still has no `supabase/migrations/` directory or `config.toml`.
- The connected Supabase project's migration ledger contains exactly 21 applied migrations, versions `20261129000241` through `20261215161526`. The migration ledger proves applied versions/names, but it does not supply the SQL source bodies.
- Therefore, the repository cannot yet reproduce the deployed schema from migration files. Do not generate fake historical migration files from the names below, and do not use `db reset` or replay these migrations against production.

### Exact applied migration ledger

| Version | Applied migration name |
|---|---|
| `20261129000241` | `add_authenticated_current_user_role_rpc` |
| `20261129010239` | `add_super_admin_delete_keluarga_rpc` |
| `20261129022931` | `create_kk_iuran_exemptions` |
| `20261129082321` | `add_multi_invoice_payment_receipts` |
| `20261129082345` | `add_secure_multi_invoice_payment_rpc` |
| `20261129094327` | `atomic_rt_settings_and_officers_save` |
| `20261129094946` | `seed_social_and_expense_cash_categories` |
| `20261129095546` | `strengthen_cash_transaction_validation` |
| `20261129100501` | `validate_official_dues_periods_from_2027` |
| `20261129101025` | `enforce_cash_transaction_start_date` |
| `20261129101502` | `allow_staff_read_fee_types_and_households` |
| `20261129101525` | `move_batch_payment_definer_to_private_schema` |
| `20261129102148` | `secure_batch_payment_cancellation_flow` |
| `20261129102204` | `include_batch_payments_in_single_payment_validation` |
| `20261201231407` | `restrict_announcement_access_to_staff` |
| `20261205085044` | `allow_december_2026_test_period` |
| `20261205122959` | `revoke_unneeded_anon_table_access` |
| `20261215160828` | `jenis_iuran_kategori_kas_and_batch_cash_mapping` |
| `20261215160903` | `route_single_iuran_payments_to_selected_cash_category` |
| `20261215161244` | `ensure_batch_payment_cash_category_idempotency` |
| `20261215161526` | `allow_batch_cash_transactions_per_category` |

### Exact RLS policy inventory

The read-only live catalog returned 40 policies across 16 tables. The separate `user_roles` table has RLS enabled but no policies and no direct `authenticated` table grant in the inspected grants.

| Table | Policy names and commands |
|---|---|
| `audit_logs` | `admin_insert_audit_logs` (INSERT); `admin_view_audit_logs` (SELECT) |
| `jenis_iuran` | `admin_insert_jenis_iuran` (INSERT); `admin_select_jenis_iuran` (SELECT); `admin_update_jenis_iuran` (UPDATE); `staff_select_jenis_iuran` (SELECT) |
| `kategori_kas` | `admin_baca_kategori_kas` (SELECT); `super_admin_edit_kategori_kas` (UPDATE); `super_admin_hapus_kategori_kas` (DELETE); `super_admin_tambah_kategori_kas` (INSERT) |
| `keluarga` | `admin_manage_keluarga` (ALL); `staff_select_keluarga` (SELECT) |
| `pembayaran_iuran` | `admin_select_pembayaran_iuran` (SELECT) |
| `pembayaran_iuran_batch` | `pembayaran_batch_staff_select` (SELECT) |
| `pembayaran_iuran_batch_detail` | `pembayaran_batch_detail_staff_select` (SELECT) |
| `pengaturan_rt` | `petugas_baca_pengaturan_rt` (SELECT); `super_admin_edit_pengaturan_rt` (UPDATE); `super_admin_tambah_pengaturan_rt` (INSERT) |
| `pengecualian_iuran_kk` | `super_admin_insert_pengecualian_iuran_kk` (INSERT); `super_admin_read_pengecualian_iuran_kk` (SELECT); `super_admin_update_pengecualian_iuran_kk` (UPDATE) |
| `pengumuman_rt` | `pengumuman_staff_delete` (DELETE); `pengumuman_staff_insert` (INSERT); `pengumuman_staff_read_only` (SELECT); `pengumuman_staff_update` (UPDATE) |
| `periode_iuran` | `admin_insert_periode_iuran` (INSERT); `admin_select_periode_iuran` (SELECT); `admin_update_periode_iuran` (UPDATE) |
| `periode_iuran_penerima` | `Admin dapat melihat penerima iuran` (SELECT); `Admin dapat memilih penerima saat draft` (INSERT); `Admin dapat menghapus pilihan saat draft` (DELETE) |
| `profiles` | `admin_insert_profile` (INSERT); `admin_update_profile` (UPDATE); `admin_view_profiles` (SELECT) |
| `riwayat_pengecualian_iuran_kk` | `super_admin_read_riwayat_pengecualian_iuran_kk` (SELECT) |
| `susunan_pengurus_rt` | `petugas_baca_susunan_pengurus` (SELECT); `super_admin_edit_pengurus` (UPDATE); `super_admin_tambah_pengurus` (INSERT) |
| `tagihan_iuran` | `admin_select_tagihan_iuran` (SELECT) |
| `transaksi_kas` | `admin_baca_transaksi_kas` (SELECT) |

### RPC and SECURITY DEFINER inventory

The live catalog confirms these security-critical private routines are SECURITY DEFINER and use an empty search_path. Preserve fully qualified object references and review every direct EXECUTE grant during the migration:

- `private.is_admin()`, `private.is_staff()`
- `private.buat_tagihan_iuran(bigint)`
- `private.tutup_periode_iuran(bigint)`
- `private.catat_pembayaran_iuran(bigint, numeric, text, text, text)`
- `private.catat_pembayaran_iuran_batch(jsonb, text, text)`
- `private.catat_pembayaran_iuran_batch(jsonb, text, text, date)`
- `private.catat_transaksi_kas(bigint, text, numeric, date, text, text)`
- `private.batalkan_pembayaran_iuran(bigint)`
- `private.batalkan_pembayaran_iuran_batch(bigint)`
- `private.batalkan_pembayaran_iuran_batch(bigint, text)`
- `private.batalkan_transaksi_kas(bigint)`
- `private.hapus_keluarga(uuid)`
- `private.catat_riwayat_pengecualian_iuran_kk()`
- Trigger functions for payment/cash synchronization are also SECURITY DEFINER and must remain internal.

Public SQL wrappers delegate to private implementations. The inspected public signatures include `get_my_role()`, `buat_tagihan_iuran(bigint)`, `tutup_periode_iuran(bigint)`, `catat_pembayaran_iuran(bigint, numeric, text, text, text)`, both batch-payment overloads, `catat_transaksi_kas(bigint, text, numeric, date, text, text)`, payment/cash cancellation wrappers, `hapus_keluarga(uuid)`, and `simpan_pengaturan_rt_dan_pengurus(jsonb, jsonb)`.

**Overload-level EXECUTE grant warning:** the one-argument private and public batch-cancellation overloads and the three-argument batch-payment overload were observed with postgres-only ACLs; the corresponding two-argument cancellation and four-argument batch-payment overloads had authenticated EXECUTE. Do not normalize these grants or assume overloads share privileges. Recheck exact ACLs after every proposed change.

### View security and grants

- The five public cash-book/report views (`buku_kas`, `ringkasan_bulanan_kas`, `ringkasan_kategori_kas`, `ringkasan_saldo_kas`, `ringkasan_tahunan_kas`) were all observed with `security_invoker=true`.
- `authenticated` has SELECT on these views; `anon` does not have SELECT.
- The inspected application tables grant table-level DML to `authenticated` on some tables, while RLS policies gate rows/actions. Do not mistake table grants for row authorization or remove/expand them without validating every client workflow.
- The `user_roles` table remains a special case: RLS enabled, no policies, and no direct authenticated grant. Keep it inaccessible directly; use a narrow trusted function for self-scoped effective-access reads and server-controlled mutations.

### Security implications and next implementation order

1. Preserve the current production schema and data. This capture was read-only.
2. Recover a reproducible schema baseline from Supabase's deployed schema export or a controlled `db pull` against a disposable/local target, then compare it with the live migration ledger. Do not attempt to reconstruct the 21 SQL files by guessing.
3. Capture all exact function bodies, policy expressions, table/view definitions, triggers, sequence ownership and grants into a reviewable schema snapshot before designing a migration.
4. Implement a separate permission predicate per action/domain; do not redefine `is_staff()` as a blanket compatibility shortcut.
5. Keep cancellation, family deletion, exception handling, account/access administration and cash-category administration restricted until their final permission keys and test cases are explicitly mapped.
6. Validate the candidate schema/migrations in an isolated database, including direct RPC invocation and every overload ACL, before considering a production change.

**Stage status:** live migration ledger, exact RLS policy names, critical RPC signatures/SECURITY DEFINER status, overload ACL differences and view security options have been captured. The repository migration-source gap remains unresolved; no migration or production schema write has been made.


## Trigger dependency inventory — read-only capture (2026-12-25)

The deployed schema contains 15 non-internal triggers across application tables. Preserve these when preparing any authorization migration; payment/cash synchronization and exception history are especially sensitive because they maintain financial/audit consistency.

| Table | Trigger | Event | Function | SECURITY DEFINER |
|---|---|---|---|---|
| `jenis_iuran` | `set_jenis_iuran_updated_at` | BEFORE UPDATE | `private.set_updated_at()` | No |
| `kategori_kas` | `trg_lindungi_kategori_kas` | BEFORE UPDATE | `private.lindungi_kategori_kas()` | No |
| `keluarga` | `set_keluarga_updated_at` | BEFORE UPDATE | `private.set_updated_at()` | No |
| `pembayaran_iuran` | `set_pembayaran_iuran_updated_at` | BEFORE UPDATE | `private.set_updated_at()` | No |
| `pembayaran_iuran` | `trg_pembayaran_ke_buku_kas` | AFTER INSERT | `private.sinkron_pembayaran_ke_buku_kas()` | Yes |
| `pembayaran_iuran` | `trg_sinkron_pembatalan_pembayaran_kas` | AFTER UPDATE OF status_pembayaran | `private.sinkron_pembatalan_pembayaran_kas()` | Yes |
| `pembayaran_iuran_batch` | `trg_pembatalan_pembayaran_batch_ke_kas` | AFTER UPDATE OF status_pembayaran | `private.sinkron_pembatalan_pembayaran_batch_ke_kas()` | Yes |
| `pembayaran_iuran_batch` | `trg_pembayaran_batch_ke_buku_kas` | AFTER INSERT | `private.sinkron_pembayaran_batch_ke_buku_kas()` | Yes |
| `pengaturan_rt` | `trg_updated_pengaturan_rt` | BEFORE UPDATE | `private.catat_perubahan_pengaturan_rt()` | No |
| `pengecualian_iuran_kk` | `trg_catat_riwayat_pengecualian_iuran_kk` | AFTER INSERT OR UPDATE | `private.catat_riwayat_pengecualian_iuran_kk()` | Yes |
| `periode_iuran` | `set_periode_iuran_updated_at` | BEFORE UPDATE | `private.set_updated_at()` | No |
| `periode_iuran` | `trg_kunci_nominal_periode` | BEFORE UPDATE OF nominal, status_periode | `private.kunci_nominal_periode()` | No |
| `periode_iuran` | `trg_pastikan_periode_draft` | BEFORE INSERT | `private.pastikan_periode_draft()` | No |
| `periode_iuran_penerima` | `trg_jaga_penerima_periode` | BEFORE INSERT OR DELETE | `private.jaga_penerima_periode()` | No |
| `susunan_pengurus_rt` | `trg_updated_susunan_pengurus` | BEFORE UPDATE | `private.catat_perubahan_pengaturan_rt()` | No |
| `transaksi_kas` | `trg_validasi_kategori_transaksi_kas` | BEFORE INSERT OR UPDATE OF kategori_id, jenis_transaksi | `private.validasi_kategori_transaksi_kas()` | No |

### Helper dependencies found in deployed function bodies

- `private.buat_tagihan_iuran(bigint)`, `private.tutup_periode_iuran(bigint)`, `private.catat_pembayaran_iuran(bigint, numeric, text, text, text)`, the four-argument batch-payment overload and `private.catat_transaksi_kas(...)` depend on `private.is_staff()`.
- `private.batalkan_pembayaran_iuran(bigint)`, both `private.batalkan_pembayaran_iuran_batch` overloads, `private.batalkan_transaksi_kas(bigint)` and the exception-history trigger function depend on `private.is_admin()`.
- `private.catat_transaksi_kas(...)` also checks `private.is_admin()` for `saldo_awal`; that stronger special case must not be lost when the ordinary cash permission is introduced.
- `private.hapus_keluarga(uuid)` performs its own explicit `user_roles.role = 'super_admin'` check rather than calling either helper.
- `public.get_my_role()` delegates to both helpers and collapses the result to legacy `super_admin | admin | null`.
- `public.simpan_pengaturan_rt_dan_pengurus(jsonb, jsonb)` delegates its authorization to `private.is_admin()`.

The trigger/function inventory confirms that authorization changes cannot be limited to RLS policies alone. SECURITY DEFINER routines and triggers must be reviewed as one dependency graph. In particular, do not add permission checks to financial synchronization triggers in a way that blocks legitimate atomic payment-to-cash synchronization.

### Runtime platform snapshot

The connected project is `portal-rt023`, region `ap-southeast-1`, status `ACTIVE_HEALTHY`, PostgreSQL major version 17 (reported engine version `17.12.0.002`). The `authenticated` and `anon` roles do not have BYPASSRLS; `service_role` and `postgres` do. Any local validation must reproduce PostgreSQL 17 behavior, especially view `security_invoker` semantics.

**Baseline capture status:** applied migration ledger, table columns, RLS policy names, key RPC definitions, function ACL differences, cash/report view definitions and security options, trigger inventory, and helper dependencies have now been captured read-only. A complete reproducible schema export (including every table constraint/index/sequence and all function bodies) is still required before drafting an executable migration.


## Canonical staff Edge Function — operation-level review (read-only source review)

Reviewed the captured deployed `manage-rt-staff` v6 source in this PR branch. It is a recovery snapshot, not approved deployment code.

| Action | Current behavior in recovered v6 | Required hybrid-model change |
|---|---|---|
| `list` | Caller must pass legacy `get_my_role() = super_admin`; service-role client lists Auth users and joins profiles/roles in chunks | Keep list operation Super Admin-only; return trusted role, active state and effective permissions from a single authoritative source; avoid exposing unnecessary Auth metadata |
| `create` | Creates Auth user, profile and legacy `admin` role; attempts compensating deletion on later insert failure | Require explicit base role and validated overrides; prohibit client-supplied protected roles; use transactional server-side workflow where possible; audit actor and target |
| `update` | Only targets legacy `admin`; updates Auth full_name and profile | Permit only approved profile fields; keep profile changes separate from role/permission administration |
| `update_email` | Updates Auth email then profile email; attempts rollback if profile update fails | Preserve verified email-change flow and reconcile rollback failure; audit the change |
| `update_password` | Updates target password after length validation | Keep separate from role permissions; require a deliberate reset/update flow and audit actor/target without logging secrets |
| `disable` / `enable` | Sets Auth ban duration; does not store an independent app active flag | Establish one canonical active-state source; ensure inactive users fail closed at database operations, not only sign-in |
| `reset` | Generates recovery link; self-reset is blocked in this action | Keep Super Admin-only; never expose recovery tokens/links in logs or audit metadata |

### Confirmed gaps to close before replacing the deployed function

1. Authorization is a single legacy Super Admin check through `get_my_role()`; it does not yet validate hybrid permissions or the target's active state.
2. New accounts are always assigned legacy `admin`, not one of the five approved role keys.
3. Active state is inferred from Auth `banned_until`; no independent app lifecycle field or database-side active check exists in the captured baseline.
4. The function does not write an explicit application audit event for create, update, email/password changes, disable/enable or reset.
5. It does not guard against disabling the final active Super Admin as an invariant in the database. The current target-role check prevents managing a Super Admin through this function, but that is not a complete final-admin concurrency safeguard.
6. Multi-step Auth/profile/role changes use compensating operations; rollback errors in some paths are not consistently surfaced. A new implementation must make partial-failure states explicit and recoverable.
7. CORS currently allows all origins. Before deployment, scope origins to the actual portal origins and keep the authorization check independent of CORS.
8. Existing self-protection is action-specific (disable/reset); the new implementation must also prevent self role/override changes and self activation escalation.

### Canonical lifecycle design constraints

- Use one implementation only: `manage-rt-staff` is the current frontend integration and should become the canonical function after the database contract is ready. The archived `admin-users-v2.ts` remains reference-only.
- Do not delete `user_roles` rows to disable accounts. Role identity must remain intact when an account becomes inactive.
- Keep account active state separate from base role and permission overrides.
- The Edge Function must authenticate the bearer token with `auth.getUser()`, derive the actor from the verified user, and authorize the action using trusted database-side logic; never accept actor ID/role/permissions from the request body.
- Use service-role access only after caller authorization, validate all target IDs and payloads, protect the final active Super Admin transactionally, and emit immutable audit events.
- Do not deploy this recovered/refactored function until the database contract, tests, origin allowlist and failure-recovery behavior are reviewed.

**Stage status:** Edge Function action/lifecycle review completed. No Edge Function was deployed or changed in Supabase. The source file remains an archival baseline pending a tested replacement.


## Frontend authorization inventory — expanded source trace (main, read-only)

The initial frontend inventory has been extended across the main application shell, navigation, account pages and operational hooks. This is a source-code inventory only; the PR's new resolver is not yet wired into these callers.

### Legacy role contract and role loading

- `src/types/index.ts` defines `Role = "super_admin" | "admin"`; none of the five hybrid role keys are accepted by the current application type.
- `src/hooks/usePortalDataLoader.ts` calls `get_my_role()`, stores the legacy string as `Role`, and then loads portal data. The loader also suppresses exception data for every role other than `super_admin`.
- `src/hooks/useAuthSession.ts` is authentication/session state only; it does not supply an active flag or effective permissions.

### Explicit UI gates observed

| Surface / source | Current client-side condition | Hybrid migration requirement |
|---|---|---|
| Admin account loading in `src/App.tsx` and `useAdminAccountManagement.ts` | `role === "super_admin"` | Replace display guard with `staff.manage` / `access.manage` affordances; Edge Function remains enforcement boundary |
| Cash category page in `src/App.tsx`, `useCashCategoryManagement.ts`, `MobileMoreMenu.tsx` | Super Admin only | Use `cash.categories.manage`; keep server-side policy |
| Dues-type create/edit/delete in `useDuesTypeManagement.ts` | Super Admin only | Map to a dedicated type-management permission or explicitly include it in `dues.manage` only after policy decision |
| RT settings save in `useSaveRtSettings.ts` | Super Admin only | Use `settings.manage`; officer roster updates may need separate `officers.manage` and a separate RPC contract |
| Exception create/toggle in `useExceptionManagement.ts` | Super Admin only | Preserve `exceptions.manage` as protected pending explicit approval |
| Payment cancellation in `App.tsx` and `usePaymentCancellation.ts` | Super Admin only | Preserve a distinct protected cancellation permission; do not infer it from `payments.manage` |
| Create billing period button in `src/App.tsx` | Visible to any non-null role | Gate with `dues.manage`; database RPC must independently enforce it |
| Payment recording in `useRecordPayment.ts` | No role check in the hook | Gate with `payments.manage` in UI and enforce in both batch-payment overloads |
| Cash transaction recording in `useCashTransaction.ts` | No role check in the hook | Gate with `cash.manage`; database routine must enforce action permission and preserve Super Admin-only opening balance |
| Sidebar in `PortalSidebar.tsx` | Only Pengecualian Iuran is filtered by Super Admin role | Filter each route by its read/manage permission; do not rely on route hiding for security |
| Mobile menu in `MobileMoreMenu.tsx` | Settings, Buku Kas, Laporan and Pengumuman visible to all; category/exception items Super Admin-only | Filter each item using effective permissions; route guards must also deny direct navigation |
| Peran & Akses in `AccountAccessPage.tsx` | Every non-Super-Admin is labelled Admin/Petugas; active pill is hardcoded | Render trusted role, active state, effective permissions and deny overrides from the server response |

### Key implementation observations

- UI checks are inconsistent: some writes are explicitly Super Admin-only, while period creation, payment recording and cash recording are exposed to any signed-in role and rely on database-side checks.
- The current UI does not yet understand `ketua_rt`, `bendahara`, `sekretaris` or `admin_petugas`; adding those values to the type alone would not implement the access model.
- A single `dues.manage` permission may not be sufficiently granular for dues-type configuration versus period creation/publication. Keep those separate until the exact role matrix is approved and enforced.
- A single `payments.manage` permission must not automatically authorize cancellation. Cancellation is a reversal operation with stronger audit and data-integrity impact.
- Settings and officer-roster editing are currently combined through `simpan_pengaturan_rt_dan_pengurus`; split or explicitly validate these operations before granting `officers.manage` independently.
- Navigation and direct route state are presentation concerns only. Sensitive services, RPCs, RLS policies and Edge Functions must each enforce the relevant action permission.

**Stage status:** expanded frontend role-consumer trace completed for the identified high-impact pages and hooks. Full repository-wide confirmation of every service write path and all data-loading routes remains part of integration testing; no application production code was changed by this audit.


## Frontend service write-path inventory — targeted service scan (main, read-only)

The service layer exposes these database mutations. Each call must be paired with a matching permission check at the trusted RPC/RLS boundary and a client affordance check after the effective-access response is integrated.

| Service | Current write surface | Required permission / restriction |
|---|---|---|
| `familyService.ts` | `keluarga` INSERT/UPDATE, bulk INSERT for import, `hapus_keluarga` RPC | `families.manage` for approved create/update/import; delete remains Super Admin-only |
| `duesTypeService.ts` | `jenis_iuran` INSERT/UPDATE/DELETE | Keep Super Admin-only until dues-type configuration has its own explicitly approved permission; do not silently treat it as ordinary period management |
| `periodService.ts` | Create `periode_iuran`; insert/delete `periode_iuran_penerima`; delete `periode_iuran`; call `tutup_periode_iuran` and `buat_tagihan_iuran` RPCs | `dues.manage` for draft/recipient/publish/close actions; period deletion requires separate verification because the live grant/policy inventory does not show authenticated DELETE permission on `periode_iuran` |
| `paymentService.ts` | Call `catat_pembayaran_iuran_batch` and payment/batch cancellation RPCs | `payments.manage` for recording; cancellation stays separately protected |
| `cashService.ts` | Call `catat_transaksi_kas` RPC | `cash.manage`; opening balance remains Super Admin-only |
| `cashCategoryService.ts` | `kategori_kas` INSERT/UPDATE/DELETE | `cash.categories.manage`, Super Admin-only baseline |
| `exceptionService.ts` | `pengecualian_iuran_kk` INSERT/UPDATE | `exceptions.manage`, preserve current Super Admin-only policy |
| `settingsService.ts` | Call `simpan_pengaturan_rt_dan_pengurus` RPC | Split `settings.manage` and `officers.manage` only after the combined RPC is safely redesigned |
| `adminService.ts` | Invoke `manage-rt-staff` Edge Function | Super Admin-only `staff.manage` / `access.manage`; trusted Edge Function enforcement |

### Service-to-policy mismatches to verify

- `periodService.ts` contains a period DELETE call, but the live table ACL snapshot did not show authenticated DELETE on `periode_iuran`, and the live RLS policy inventory has no DELETE policy for that table. Treat this as an unverified/likely blocked code path; do not add a new grant or policy until its actual caller and business need are confirmed.
- The batch-payment service selects an overload based on cancellation reason. The overload chosen by each caller must be matched against the exact deployed signature and EXECUTE ACL; do not infer permissions from the function name alone.
- Several service functions intentionally have no client role guard. This is acceptable only when the RPC/RLS boundary is correct; the UI migration should add permission-based affordances without weakening server enforcement.
- The frontend import path and direct table writes must be tested with each intended role, including denied requests through the API directly.

**Stage status:** key service write paths are mapped to permission domains. The inventory is targeted at known data-mutating services; remaining non-mutating reads and less-used hooks are not yet exhaustively classified.
