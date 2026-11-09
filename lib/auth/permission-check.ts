export function hasPermissionBypassRole(activeRoleNames: string[]) {
  const allowedRoles = ["Super Administrator", "Administrator"]
  return activeRoleNames.some((role) => allowedRoles.includes(role))
}

export function hasSuperAdminRole(activeRoleNames: string[]) {
  return activeRoleNames.includes("Super Administrator")
}

export function hasPermission(
  permissionNames: string[],
  permissionName: string,
  superAdmin: boolean
) {
  return superAdmin || permissionNames.includes(permissionName)
}
