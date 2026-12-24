export const STAFF_ROLES = [
  "super_admin",
  "ketua_rt",
  "bendahara",
  "sekretaris",
  "admin_petugas",
] as const;

export type StaffRole = (typeof STAFF_ROLES)[number];

export const PERMISSIONS = [
  "dashboard.read",
  "families.read",
  "families.manage",
  "families.import",
  "families.export",
  "families.delete",
  "dues.read",
  "dues.manage",
  "periods.create",
  "payments.read",
  "payments.manage",
  "payments.record",
  "cash.read",
  "cash.manage",
  "cash.record",
  "cash.categories.manage",
  "reports.read",
  "reports.publish",
  "announcements.create",
  "announcements.read",
  "announcements.manage",
  "settings.read",
  "settings.manage",
  "officers.manage",
  "exceptions.manage",
  "staff.manage",
  "access.manage",
  "audit.read",
] as const;

export type Permission = (typeof PERMISSIONS)[number];
export type PermissionOverride = {
  permission: Permission;
  effect: "grant" | "deny";
};

const ALL_PERMISSIONS: readonly Permission[] = PERMISSIONS;

const ROLE_PERMISSIONS: Record<StaffRole, readonly Permission[]> = {
  super_admin: ALL_PERMISSIONS,
  ketua_rt: [
    "dashboard.read",
    "families.read",
    "dues.read",
    "payments.read",
    "cash.read",
    "reports.read",
    "announcements.read",
    "announcements.create",
    "audit.read",
  ],
  bendahara: [
    "dashboard.read",
    "families.read",
    "dues.read",
    "periods.create",
    "payments.read",
    "payments.record",
    "cash.read",
    "cash.record",
    "reports.read",
    "reports.publish",
    "announcements.read",
  ],
  sekretaris: [
    "dashboard.read",
    "families.read",
    "families.manage",
    "families.import",
    "families.export",
    "announcements.read",
    "announcements.create",
  ],
  admin_petugas: [],
};

const PROTECTED_PERMISSIONS: readonly Permission[] = [
  "families.delete",
  "staff.manage",
  "access.manage",
  "settings.manage",
  "cash.categories.manage",
];

/**
 * Resolves the UI's effective permission set.
 *
 * This helper is for consistent presentation and client-side affordances only.
 * PostgreSQL RLS/RPC and trusted Edge Functions remain the security boundary.
 * Unknown roles fail closed. Explicit deny overrides always win over grants.
 */
export function resolveEffectivePermissions(
  role: StaffRole | string | null | undefined,
  overrides: readonly PermissionOverride[] = [],
  isActive = true,
): ReadonlySet<Permission> {
  if (!isActive || !role || !STAFF_ROLES.includes(role as StaffRole)) {
    return new Set();
  }

  const typedRole = role as StaffRole;
  const effective = new Set<Permission>(
    typedRole === "super_admin" ? ALL_PERMISSIONS : ROLE_PERMISSIONS[typedRole],
  );
  // Treat persisted/API-provided overrides as untrusted runtime data even
  // though the TypeScript contract is narrow.
  const validOverrides = overrides.filter(
    (item) =>
      item &&
      PERMISSIONS.includes(item.permission) &&
      (item.effect === "grant" || item.effect === "deny"),
  );
  const denied = new Set(
    validOverrides
      .filter((item) => item.effect === "deny")
      .map((item) => item.permission),
  );

  for (const item of validOverrides) {
    if (item.effect === "grant" && !denied.has(item.permission)) {
      if (!PROTECTED_PERMISSIONS.includes(item.permission)) {
        effective.add(item.permission);
      }
    }
  }

  // Explicit deny takes precedence over base-role permissions and grants,
  // including for Super Admin. Protected permissions can never be granted
  // through an account-level override.
  for (const permission of denied) {
    effective.delete(permission);
  }

  return effective;
}

export function hasPermission(
  permissions: ReadonlySet<Permission>,
  permission: Permission,
): boolean {
  return permissions.has(permission);
}
