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
