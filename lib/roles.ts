export type Role = "staff" | "manager" | "hr" | "finance" | "isw" | "bizhead" | "admin";

const MAP: [Role, string | undefined][] = [
  ["staff", process.env.GROUP_ALL_STAFF],
  ["manager", process.env.GROUP_MANAGERS],
  ["hr", process.env.GROUP_HR],
  ["finance", process.env.GROUP_FINANCE],
  ["isw", process.env.GROUP_ISW],
  ["bizhead", process.env.GROUP_BUSINESS_HEADS],
  ["admin", process.env.GROUP_PORTAL_ADMINS]
];

/** Map Entra group object IDs (from `groups` claim) and App Roles (`roles` claim) to portal roles. */
export function rolesFromClaims(groups: string[] = [], appRoles: string[] = []): Role[] {
  const out = new Set<Role>(["staff"]);
  for (const [role, ids] of MAP) {
    if (!ids) continue;
    if (ids.split(",").map((s) => s.trim()).some((id) => groups.includes(id))) out.add(role);
  }
  for (const r of appRoles) {
    const norm = r.trim().toLowerCase() as Role;
    if (ALL_ROLES.includes(norm)) out.add(norm);
  }
  return [...out];
}

/** @deprecated Use rolesFromClaims */
export const rolesFromGroups = (groups: string[] = []) => rolesFromClaims(groups, []);

export const ALL_ROLES: Role[] = ["staff", "manager", "hr", "finance", "isw", "bizhead", "admin"];

export function can(roles: Role[] | undefined, ...need: Role[]) {
  if (!roles) return false;
  return roles.includes("admin") || need.some((r) => roles.includes(r));
}
