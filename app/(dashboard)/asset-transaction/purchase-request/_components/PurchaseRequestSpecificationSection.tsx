"use client"

import { Field, FieldError } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { SearchableSelect } from "@/components/ui/searchable-select"
import type {
  assetSpecOptionType,
  assetSpecValueOptionType,
} from "@/data/select"
import type { purchaseRequestSchemaType } from "@/lib/formSchemas/purchase-request-schema"
import type { FieldError as ReactHookFormFieldError } from "react-hook-form"
import {
  type Control,
  Controller,
  useFieldArray,
  useWatch,
} from "react-hook-form"

interface PurchaseRequestSpecificationSectionProps {
  index: number
  control: Control<purchaseRequestSchemaType>
  specs: assetSpecOptionType[]
  specValues: assetSpecValueOptionType[]
  errors: { specifications?: { root?: ReactHookFormFieldError } } | undefined
}

export default function PurchaseRequestSpecificationSection({
  index,
  control,
  specs,
  specValues,
  errors,
}: PurchaseRequestSpecificationSectionProps) {
  const { fields: specFields } = useFieldArray({
    control,
    name: `details.${index}.specifications`,
    keyName: "fieldId",
  })
  const selectedSpecifications =
    useWatch({ control, name: `details.${index}.specifications` }) ?? []
  const selectedAssetCodeId = useWatch({
    control,
    name: `details.${index}.assetCodeId`,
  })
  const filteredSpecs = selectedAssetCodeId
    ? specs.filter((spec) => spec.codeId === selectedAssetCodeId)
    : []

  function getSpecValueItems(specId: string, currentValue: string) {
    const items = specValues
      .filter((option) => option.specId === specId && option.value)
      .map((option) => ({ label: option.value, value: option.value }))

    if (
      currentValue &&
      !items.some(
        (option) => option.value.toLowerCase() === currentValue.toLowerCase()
      )
    ) {
      items.push({ label: currentValue, value: currentValue })
    }

    return items
  }

  return (
    <div className="mt-4 rounded border p-3">
      <div className="mb-3 flex items-center justify-between">
        <h5 className="text-sm font-medium text-muted-foreground">
          Specifications
        </h5>
      </div>
      {errors?.specifications?.root && (
        <p className="mb-2 text-sm text-destructive">
          {errors.specifications.root.message}
        </p>
      )}
      <div className="flex flex-col gap-3">
        {specFields.length ? (
          specFields.map((spec, specIndex) => {
            const selectedSpecId = selectedSpecifications[specIndex]?.specId ?? ""
            const selectedSpec = filteredSpecs.find(
              (option) => option.id === selectedSpecId
            )
            const isSelectSpec = selectedSpec?.type === "SELECT"
            const createable = Boolean(selectedSpec?.createable)
            const required = Boolean(selectedSpec?.isRequired)

            return (
              <div
                key={spec.fieldId}
                className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start"
              >
                <Controller
                  name={`details.${index}.specifications.${specIndex}.specId`}
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <Input
                        id={field.name}
                        value={selectedSpec?.name ?? ""}
                        readOnly
                        tabIndex={-1}
                        aria-invalid={fieldState.invalid}
                        placeholder="Specification"
                      />
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />
                <Controller
                  name={`details.${index}.specifications.${specIndex}.specValue`}
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      {isSelectSpec ? (
                        <SearchableSelect
                          id={field.name}
                          name={field.name}
                          options={getSpecValueItems(selectedSpecId, field.value)}
                          value={field.value}
                          onValueChange={field.onChange}
                          creatable={createable}
                          onCreateOption={createable ? field.onChange : undefined}
                          placeholder="Spec Value"
                          searchPlaceholder="Search spec value..."
                          emptyMessage="No spec value found"
                          required={required}
                          disabled={!selectedSpecId}
                          aria-invalid={fieldState.invalid}
                        />
                      ) : (
                        <Input
                          {...field}
                          id={field.name}
                          aria-invalid={fieldState.invalid}
                          placeholder="Spec Value"
                          autoComplete="off"
                          required={required}
                        />
                      )}
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />
              </div>
            )
          })
        ) : (
          <p className="text-sm text-muted-foreground">
            Select asset code to load specifications.
          </p>
        )}
      </div>
    </div>
  )
}
