"use client"

import {
  Field,
  FieldContent,
  FieldError,
  FieldGroup,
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
import type { assetSpecShowType } from "@/data/asset-spec"
import type { assetSpecSchemaType } from "@/lib/formSchemas/asset-spec-schema"
import type { Control, UseFormSetValue } from "react-hook-form"
import { Controller } from "react-hook-form"
import { AssetCodeCommandSelect } from "./AssetCodeCommandSelect"

interface SpecFormFieldsProps {
  control: Control<assetSpecSchemaType>
  setValue: UseFormSetValue<assetSpecSchemaType>
  selectedType: assetSpecSchemaType["type"]
  data?: assetSpecShowType
}

export function SpecFormFields({
  control,
  setValue,
  selectedType,
  data,
}: SpecFormFieldsProps) {
  return (
    <FieldGroup>
      <Controller
        name="codeId"
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Asset Code</FieldLabel>
            <AssetCodeCommandSelect
              value={field.value}
              onValueChange={field.onChange}
              initialAssetCode={data?.code ?? null}
              id={field.name}
              invalid={fieldState.invalid}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />

      <Controller
        name="name"
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Name</FieldLabel>
            <Input
              {...field}
              id={field.name}
              aria-invalid={fieldState.invalid}
              placeholder="Name"
              autoComplete="off"
              required
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />

      <Controller
        name="type"
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Type</FieldLabel>
            <Select
              name={field.name}
              value={field.value}
              onValueChange={(value) => {
                if (value) setValue("type", value)
              }}
              required
            >
              <SelectTrigger
                id={field.name}
                aria-invalid={fieldState.invalid}
                className="w-full"
              >
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="TEXT">TEXT</SelectItem>
                  <SelectItem value="SELECT">SELECT</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />

      {selectedType === "SELECT" && (
        <Controller
          name="dataTable"
          control={control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Data Table</FieldLabel>
              <Input
                {...field}
                id={field.name}
                aria-invalid={fieldState.invalid}
                placeholder="asset_brands"
                autoComplete="off"
                required
              />
              <p className="text-sm text-muted-foreground">
                Table name used to load selectable specification values.
              </p>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
      )}

      <Controller
        name="isRequired"
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Required</FieldLabel>
            <div className="flex items-center gap-2">
              <Switch
                id={field.name}
                checked={field.value}
                onCheckedChange={field.onChange}
                aria-invalid={fieldState.invalid}
                size="lg"
              />
              <span>{field.value ? "Yes" : "No"}</span>
            </div>
            <FieldContent>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </FieldContent>
          </Field>
        )}
      />

      {selectedType === "SELECT" && (
        <Controller
          name="createable"
          control={control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Createable</FieldLabel>
              <div className="flex items-center gap-2">
                <Switch
                  id={field.name}
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  aria-invalid={fieldState.invalid}
                  size="lg"
                />
                <span>{field.value ? "Yes" : "No"}</span>
              </div>
              <FieldContent>
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </FieldContent>
            </Field>
          )}
        />
      )}
    </FieldGroup>
  )
}
