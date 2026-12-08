"use client"

import { Button } from "@/components/ui/button"
import { Field, FieldGroup } from "@/components/ui/field"
import { LoadingSwap } from "@/components/ui/loading-swap"
import type { roleShowType } from "@/data/role"
import type { menuOptionsType } from "@/data/select"
import { roleSchema, type roleSchemaType } from "@/lib/formSchemas/role-schema"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useCallback, useMemo, useTransition } from "react"
import { useForm, useWatch } from "react-hook-form"
import { RoleMenuPermissions } from "./RoleMenuPermissions"
import { RoleNameField } from "./RoleNameField"
import {
  addIds,
  getRoleDefaultValues,
  removeIds,
  SET_VALUE_OPTIONS,
} from "./role-form-utils"
import { toast } from "sonner"
import { roleStore, roleUpdate } from "../action"

interface RoleFormProps {
  data?: roleShowType
  menus: menuOptionsType[]
}

export default function RoleForm({ data, menus }: RoleFormProps) {
  const [isPending, startTransition] = useTransition()
  const router = useRouter()
  const defaultValues = useMemo(() => getRoleDefaultValues(data), [data])

  const form = useForm<roleSchemaType>({
    resolver: zodResolver(roleSchema),
    defaultValues,
  })

  const {
    control,
    formState: { errors },
    getValues,
    handleSubmit,
    reset,
    setValue,
  } = form

  const selectedMenuIds = useWatch({ control, name: "menus" })
  const selectedPermissionIds = useWatch({ control, name: "permissions" })

  const selectedMenuIdSet = useMemo(
    () => new Set(selectedMenuIds ?? []),
    [selectedMenuIds]
  )
  const selectedPermissionIdSet = useMemo(
    () => new Set(selectedPermissionIds ?? []),
    [selectedPermissionIds]
  )

  const allMenuIds = useMemo(() => menus.map((menu) => menu.id), [menus])
  const allPermissionIds = useMemo(
    () =>
      menus.flatMap((menu) =>
        menu.permissions.map((permission) => permission.id)
      ),
    [menus]
  )

  const selectAll =
    allMenuIds.length > 0 &&
    allMenuIds.every((id) => selectedMenuIdSet.has(id)) &&
    allPermissionIds.every((id) => selectedPermissionIdSet.has(id))

  const handleSelectAll = useCallback(
    (checked: boolean) => {
      setValue("menus", checked ? allMenuIds : [], SET_VALUE_OPTIONS)
      setValue(
        "permissions",
        checked ? allPermissionIds : [],
        SET_VALUE_OPTIONS
      )
    },
    [allMenuIds, allPermissionIds, setValue]
  )

  const handleSelectMenu = useCallback(
    (menu: menuOptionsType, checked: boolean) => {
      const currentMenuIds = getValues("menus") ?? []
      const currentPermissionIds = getValues("permissions") ?? []
      const permissionIds = menu.permissions.map((permission) => permission.id)

      setValue(
        "menus",
        checked
          ? addIds(currentMenuIds, [menu.id])
          : removeIds(currentMenuIds, [menu.id]),
        SET_VALUE_OPTIONS
      )
      setValue(
        "permissions",
        checked
          ? addIds(currentPermissionIds, permissionIds)
          : removeIds(currentPermissionIds, permissionIds),
        SET_VALUE_OPTIONS
      )
    },
    [getValues, setValue]
  )

  const handleSelectPermission = useCallback(
    (menuId: string, permissionId: number, checked: boolean) => {
      const currentMenuIds = getValues("menus") ?? []
      const currentPermissionIds = getValues("permissions") ?? []

      if (checked && !currentMenuIds.includes(menuId)) {
        setValue("menus", addIds(currentMenuIds, [menuId]), SET_VALUE_OPTIONS)
      }

      setValue(
        "permissions",
        checked
          ? addIds(currentPermissionIds, [permissionId])
          : removeIds(currentPermissionIds, [permissionId]),
        SET_VALUE_OPTIONS
      )
    },
    [getValues, setValue]
  )

  function onSubmit(values: roleSchemaType) {
    startTransition(async () => {
      const result = data?.id
        ? await roleUpdate(data.id, values)
        : await roleStore(values)

      if (result.success) {
        reset()
        toast.success(result.message)
        router.push("/setup-aplikasi/role")
      } else {
        toast.error(result.message)
      }
    })
  }

  return (
    <form
      id="form"
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-8"
    >
      <FieldGroup>
        <RoleNameField register={form.register} errors={errors} />

        <RoleMenuPermissions
          menus={menus}
          selectedMenuIdSet={selectedMenuIdSet}
          selectedPermissionIdSet={selectedPermissionIdSet}
          selectAll={selectAll}
          errors={errors}
          onSelectAll={handleSelectAll}
          onSelectMenu={handleSelectMenu}
          onSelectPermission={handleSelectPermission}
        />
      </FieldGroup>

      <Field>
        <Button type="submit" disabled={isPending}>
          <LoadingSwap isLoading={isPending}>
            {data?.id ? "Update" : "Create"}
          </LoadingSwap>
        </Button>
      </Field>
    </form>
  )
}
