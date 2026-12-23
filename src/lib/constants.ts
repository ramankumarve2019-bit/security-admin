/**
 * Central catalogue of modules, permissions and role definitions.
 *
 * Permission keys follow the `<module>.<action>` convention. The wildcard `*`
 * grants every permission and is only assigned to the Super Admin role.
 */

export const PERMISSION_MODULES = {
  dashboard: "Dashboard",
  employees: "Security Personnel",
  applications: "Recruitment & Applications",
  clients: "Clients",
  locations: "Client Locations",
  contracts: "Contracts",
  assignments: "Security Assignments",
  shifts: "Shift Management",
  rosters: "Duty Roster",
  attendance: "Attendance",
  "attendance-corrections": "Attendance Corrections",
  leaves: "Leave Management",
  payroll: "Salary & Payroll",
  invoices: "Client Billing",
  payments: "Payments",
  incidents: "Incidents",
  complaints: "Complaints",
  announcements: "Announcements",
  messages: "Messages",
  notifications: "Notifications",
  reports: "Reports",
  users: "Users & Permissions",
  roles: "Roles & Permissions",
  settings: "System Settings",
  profile: "Profile",
  files: "Document Vault",
} as const;

export const PERMISSION_ACTIONS = [
  "read",
  "create",
  "update",
  "delete",
  "approve",
  "export",
] as const;

export type PermissionModule = keyof typeof PERMISSION_MODULES;
export type PermissionAction = (typeof PERMISSION_ACTIONS)[number];

export const ALL_PERMISSION_KEYS: string[] = [
  "*",
  ...Object.keys(PERMISSION_MODULES).flatMap((module) =>
    PERMISSION_ACTIONS.map((action) => `${module}.${action}`),
  ),
];

export function permissionKey(module: string, action: string) {
  return `${module}.${action}`;
}

export function describePermission(key: string) {
  if (key === "*") return "Full system access";
  const [module, action] = key.split(".");
  const moduleLabel = PERMISSION_MODULES[module as PermissionModule];
  if (!moduleLabel) return key;
  const actionLabel =
    {
      read: "View",
      create: "Create",
      update: "Update",
      delete: "Delete",
      approve: "Approve",
      export: "Export",
    }[action as PermissionAction] ?? action;
  return `${actionLabel} ${moduleLabel}`;
}

export const SYSTEM_ROLES = [
  "Super Admin",
  "Admin",
  "HR Manager",
  "Recruitment Executive",
  "Operations Manager",
  "Site Supervisor",
  "Accounts Manager",
] as const;

export type SystemRole = (typeof SYSTEM_ROLES)[number];

const P = PERMISSION_ACTIONS;

/** Helper that builds a permission list for a module. */
function modulePermissions(
  module: PermissionModule,
  actions: readonly string[],
): string[] {
  return actions.map((action) => `${module}.${action}`);
}

/**
 * Granular role → permission mapping.
 * Every backend route enforces these keys; the sidebar uses them for filtering.
 */
export const ROLE_PERMISSIONS: Record<SystemRole, string[]> = {
  "Super Admin": ["*"],

  Admin: [
    ...Object.keys(PERMISSION_MODULES).flatMap((module) =>
      modulePermissions(module as PermissionModule, P),
    ),
  ],

  "HR Manager": [
    "dashboard.read",
    ...modulePermissions("employees", ["read", "create", "update", "delete", "export"]),
    "files.read",
    ...modulePermissions("applications", ["read", "create", "update", "approve", "export"]),
    ...modulePermissions("leaves", ["read", "update", "approve", "export"]),
    ...modulePermissions("attendance-corrections", ["read", "approve", "export"]),
    "attendance.read",
    "reports.read",
    "reports.export",
  ],

  "Recruitment Executive": [
    "dashboard.read",
    ...modulePermissions("applications", ["read", "create", "update", "approve", "export"]),
    ...modulePermissions("employees", ["read", "create"]),
    "files.read",
    "reports.read",
  ],

  "Operations Manager": [
    "dashboard.read",
    "employees.read",
    ...modulePermissions("clients", ["read", "create", "update", "export"]),
    ...modulePermissions("locations", ["read", "create", "update", "export"]),
    ...modulePermissions("contracts", ["read", "create", "update", "export"]),
    ...modulePermissions("assignments", ["read", "create", "update", "delete", "export"]),
    ...modulePermissions("shifts", ["read", "create", "update", "delete", "export"]),
    ...modulePermissions("rosters", ["read", "create", "update", "delete", "export"]),
    "attendance.read",
    "attendance.create",
    ...modulePermissions("attendance-corrections", ["read", "approve"]),
    "leaves.read",
    ...modulePermissions("incidents", ["read", "create", "update", "export"]),
    "complaints.read",
    ...modulePermissions("messages", ["read", "create"]),
    ...modulePermissions("notifications", ["read", "create"]),
    "announcements.read",
    "reports.read",
    "reports.export",
  ],

  "Site Supervisor": [
    "dashboard.read",
    "employees.read",
    "locations.read",
    "assignments.read",
    "rosters.read",
    "rosters.update",
    "attendance.read",
    "attendance.create",
    "attendance.update",
    ...modulePermissions("attendance-corrections", ["read", "create"]),
    "leaves.read",
    ...modulePermissions("incidents", ["read", "create", "update"]),
    "complaints.read",
    "complaints.create",
    ...modulePermissions("messages", ["read", "create"]),
    "announcements.read",
  ],

  "Accounts Manager": [
    "dashboard.read",
    "employees.read",
    ...modulePermissions("payroll", ["read", "create", "update", "approve", "export"]),
    ...modulePermissions("invoices", ["read", "create", "update", "approve", "export"]),
    ...modulePermissions("payments", ["read", "create", "update", "export"]),
    "clients.read",
    "locations.read",
    "contracts.read",
    "reports.read",
    "reports.export",
  ],
};
