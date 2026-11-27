import type { SessionContext } from "@/lib/auth";

export type PermissionAction = "view" | "create" | "edit" | "delete";

export function hasPermission(session: SessionContext, moduleCode: string, action: PermissionAction): boolean {
  const perm = session.permissions[moduleCode];
  if (!perm) return false; // no module access at all
  switch (action) {
    case "view":
      return perm.canView;
    case "create":
      return perm.canCreate;
    case "edit":
      return perm.canEdit;
    case "delete":
      return perm.canDelete;
  }
}

export class PermissionDeniedError extends Error {
  constructor(moduleCode: string, action: PermissionAction) {
    super(`You don't have permission to ${action} in ${moduleCode}.`);
    this.name = "PermissionDeniedError";
  }
}

export function requirePermission(session: SessionContext, moduleCode: string, action: PermissionAction) {
  if (!hasPermission(session, moduleCode, action)) {
    throw new PermissionDeniedError(moduleCode, action);
  }
}
