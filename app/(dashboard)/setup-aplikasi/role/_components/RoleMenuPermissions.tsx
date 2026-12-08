"use client"

import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { menuOptionsType } from "@/data/select"
import type { FieldErrors } from "react-hook-form"
import type { roleSchemaType } from "@/lib/formSchemas/role-schema"

interface RoleMenuPermissionsProps {
  menus: menuOptionsType[]
  selectedMenuIdSet: Set<string>
  selectedPermissionIdSet: Set<number>
  selectAll: boolean
  errors: FieldErrors<roleSchemaType>
  onSelectAll: (checked: boolean) => void
  onSelectMenu: (menu: menuOptionsType, checked: boolean) => void
  onSelectPermission: (
    menuId: string,
    permissionId: number,
    checked: boolean
  ) => void
}

export function RoleMenuPermissions({
  menus,
  selectedMenuIdSet,
  selectedPermissionIdSet,
  selectAll,
  errors,
  onSelectAll,
  onSelectMenu,
  onSelectPermission,
}: RoleMenuPermissionsProps) {
  return (
    <Field data-invalid={Boolean(errors.menus || errors.permissions)}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-8">
              <Checkbox
                id="select-all-checkbox"
                name="select-all-checkbox"
                checked={selectAll}
                onCheckedChange={(checked) => onSelectAll(checked === true)}
                aria-label="Select all menus"
                aria-invalid={Boolean(errors.menus)}
              />
            </TableHead>
            <TableHead className="text-center">Menu</TableHead>
            <TableHead colSpan={5} className="text-center">
              Permission
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {menus.map((item) => (
            <TableRow key={item.id}>
              <TableCell>
                <Checkbox
                  id={`row-${item.id}-checkbox`}
                  name={`row-${item.id}-checkbox`}
                  checked={selectedMenuIdSet.has(item.id)}
                  onCheckedChange={(checked) =>
                    onSelectMenu(item, checked === true)
                  }
                  aria-label={`Select ${item.name}`}
                  aria-invalid={Boolean(errors.menus)}
                />
              </TableCell>
              <TableCell>{item.name}</TableCell>
              {item.permissions.map((permission) => {
                const permissionInputId = `permission-${permission.id}-checkbox`
                return (
                  <TableCell key={permission.id}>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id={permissionInputId}
                        name={permissionInputId}
                        checked={selectedPermissionIdSet.has(permission.id)}
                        onCheckedChange={(checked) =>
                          onSelectPermission(
                            item.id,
                            permission.id,
                            checked === true
                          )
                        }
                        aria-invalid={Boolean(errors.permissions)}
                      />
                      <FieldLabel htmlFor={permissionInputId}>
                        {permission.name}
                      </FieldLabel>
                    </div>
                  </TableCell>
                )
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {errors.menus && <FieldError errors={[errors.menus]} />}
      {errors.permissions && <FieldError errors={[errors.permissions]} />}
    </Field>
  )
}
