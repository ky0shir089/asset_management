import "server-only"

import { db } from "@/drizzle/db"
import { permissionRole, permissions, roleUser, sessions } from "@/drizzle/schema"
import {
  hasPermissionBypassRole,
  hasSuperAdminRole,
} from "./permission-check"
import { and, eq, inArray } from "drizzle-orm"

async function getActiveRoleNames(userId: string) {
  const userRoles = await db.query.roleUser.findMany({
    where: and(eq(roleUser.userId, userId), eq(roleUser.isActive, true)),
    with: {
      role: true,
    },
  })

  return userRoles.map(({ role }) => role.name)
}

export async function hasAnyActiveRole(userId: string, roleNames: string[]) {
  const activeRoles = await getActiveRoleNames(userId)
  return activeRoles.some((role) => roleNames.includes(role))
}

export async function isSuperAdmin(userId: string) {
  return hasSuperAdminRole(await getActiveRoleNames(userId))
}

export async function canBypassPermissions(userId: string) {
  return hasPermissionBypassRole(await getActiveRoleNames(userId))
}

export async function getUserPermissionNames(userId: string) {
  const userRoles = await db.query.roleUser.findMany({
    columns: {
      roleId: true,
    },
    where: and(eq(roleUser.userId, userId), eq(roleUser.isActive, true)),
  })

  const roleIds = userRoles.map((role) => role.roleId)

  if (!roleIds.length) {
    return []
  }

  const rows = await db
    .select({
      name: permissions.name,
    })
    .from(permissionRole)
    .innerJoin(permissions, eq(permissionRole.permissionId, permissions.id))
    .where(inArray(permissionRole.roleId, roleIds))

  return Array.from(new Set(rows.map((row) => row.name)))
}

export async function refreshUserSessionPermissions(userId: string) {
  const permissionNames = await getUserPermissionNames(userId)

  await db
    .update(sessions)
    .set({ permissions: permissionNames })
    .where(eq(sessions.userId, userId))
}

export async function refreshRoleSessionPermissions(roleId: string) {
  const assignments = await db.query.roleUser.findMany({
    columns: { userId: true },
    where: eq(roleUser.roleId, roleId),
  })

  await refreshUsersSessionPermissions(
    assignments.map(({ userId }) => userId)
  )
}

export async function refreshUsersSessionPermissions(userIds: string[]) {
  await Promise.all(
    Array.from(new Set(userIds)).map(refreshUserSessionPermissions)
  )
}

export async function refreshMenuSessionPermissions(menuId: string) {
  const assignedRoleIds = db
    .select({ roleId: permissionRole.roleId })
    .from(permissionRole)
    .innerJoin(permissions, eq(permissionRole.permissionId, permissions.id))
    .where(eq(permissions.menuId, menuId))

  const userAssignments = await db.query.roleUser.findMany({
    columns: { userId: true },
    where: inArray(roleUser.roleId, assignedRoleIds),
  })

  await refreshUsersSessionPermissions(
    userAssignments.map(({ userId }) => userId)
  )
}
