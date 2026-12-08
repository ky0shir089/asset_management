import type { roleShowType } from "@/data/role"
import type { roleSchemaType } from "@/lib/formSchemas/role-schema"

export const SET_VALUE_OPTIONS = {
  shouldDirty: true,
  shouldTouch: true,
  shouldValidate: true,
} as const

export function addIds<T extends string | number>(
  currentIds: T[],
  idsToAdd: T[]
) {
  return Array.from(new Set([...currentIds, ...idsToAdd]))
}

export function removeIds<T extends string | number>(
  currentIds: T[],
  idsToRemove: T[]
) {
  const idsToRemoveSet = new Set(idsToRemove)
  return currentIds.filter((id) => !idsToRemoveSet.has(id))
}

export function getRoleDefaultValues(data?: roleShowType): roleSchemaType {
  return {
    name: data?.name ?? "",
    menus: data?.menuRoles?.map((mr) => mr.menuId) ?? [],
    permissions:
      data?.permissionRoles
        ?.map((pr) => pr.permissionId)
        .filter((id): id is number => id !== null) ?? [],
  }
}
