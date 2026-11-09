import "server-only"

import { requireUser } from "@/data/require-user"
import { redirect } from "next/navigation"
import { cache } from "react"
import { hasPermission } from "./permission-check"
import { canBypassPermissions, getUserPermissionNames } from "./permission-query"
export {
  refreshMenuSessionPermissions,
  refreshRoleSessionPermissions,
  refreshUserSessionPermissions,
  refreshUsersSessionPermissions,
} from "./permission-query"
export { getUserPermissionNames } from "./permission-query"

export const UNAUTHORIZED_RESPONSE = {
  success: false,
  message: "Unauthorized",
} as const

export async function getSessionPermissions() {
  const user = await requireUser()
  return getUserPermissionNames(user.id)
}

export async function can(permissionName: string) {
  const user = await requireUser()
  const [permissionNames, bypass] = await Promise.all([
    getUserPermissionNames(user.id),
    canBypassPermissions(user.id),
  ])

  return hasPermission(permissionNames, permissionName, bypass)
}

export const requirePermission = cache(async (permissionName: string) => {
  const authorized = await can(permissionName)

  if (!authorized) {
    redirect("/unauthorized")
  }
})

export async function authorizeAction(permissionName: string) {
  const authorized = await can(permissionName)

  if (!authorized) {
    return {
      authorized: false,
      response: UNAUTHORIZED_RESPONSE,
    } as const
  }

  return {
    authorized: true,
  } as const
}
