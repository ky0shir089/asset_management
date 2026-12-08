"use client"

import {
  Field,
  FieldContent,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import type { moduleOptionType } from "@/data/select"
import type { menuSchemaType } from "@/lib/formSchemas/menu-schema"
import { Controller, type UseFormReturn } from "react-hook-form"

export function MenuFormFields({
  form,
  modules,
}: {
  form: UseFormReturn<menuSchemaType>
  modules: moduleOptionType[]
}) {
  const moduleItems = modules.map((module) => ({
    label: module.name,
    value: module.id,
  }))
  return (
    <>
      <Controller
        name="moduleId"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Module</FieldLabel>
            <Select
              items={moduleItems}
              name={field.name}
              value={field.value || null}
              onValueChange={(value) => field.onChange(value ?? "")}
              required
              disabled={!modules.length}
            >
              <SelectTrigger
                id={field.name}
                aria-invalid={fieldState.invalid}
                className="w-full"
              >
                <SelectValue placeholder="Module" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {modules.map((module) => (
                    <SelectItem key={module.id} value={module.id}>
                      {module.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      {(["name", "path", "key"] as const).map((name) => (
        <Controller
          key={name}
          name={name}
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>
                {name[0].toUpperCase() + name.slice(1)}
              </FieldLabel>
              <Input
                {...field}
                id={field.name}
                aria-invalid={fieldState.invalid}
                placeholder={name[0].toUpperCase() + name.slice(1)}
                autoComplete="off"
                required={name !== "key"}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
      ))}
      <Controller
        name="position"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Position</FieldLabel>
            <Input
              {...field}
              type="number"
              min={1}
              step={1}
              id={field.name}
              onChange={(event) => field.onChange(event.target.valueAsNumber)}
              aria-invalid={fieldState.invalid}
              placeholder="Position"
              autoComplete="off"
              required
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Controller
        name="isActive"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} orientation="horizontal">
            <Switch
              id={field.name}
              checked={field.value}
              onCheckedChange={field.onChange}
              aria-invalid={fieldState.invalid}
            />
            <FieldContent>
              <FieldLabel htmlFor={field.name}>Active</FieldLabel>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </FieldContent>
          </Field>
        )}
      />
    </>
  )
}
