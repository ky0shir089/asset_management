"use client"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { LoadingSwap } from "@/components/ui/loading-swap"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { assetCodeShowType } from "@/data/asset-code"
import type { assetCategoryOptionType } from "@/data/select"
import {
  assetCodeSchema,
  assetCodeSchemaType,
} from "@/lib/formSchemas/asset-code-schema"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useTransition } from "react"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"
import { NumericFormat } from "react-number-format"
import { assetCodeStore, assetCodeUpdate } from "../action"

interface AssetCodeFormProps {
  data?: assetCodeShowType
  categories: assetCategoryOptionType[]
}

export default function AssetCodeForm({
  data,
  categories,
}: AssetCodeFormProps) {
  const [isPending, startTransition] = useTransition()
  const router = useRouter()
  const categoryItems = categories.map((category) => ({
    label: category.name,
    value: category.id,
  }))

  const form = useForm<assetCodeSchemaType>({
    resolver: zodResolver(assetCodeSchema),
    defaultValues: {
      categoryId: data?.categoryId || "",
      code: data?.code || "",
      name: data?.name || "",
      defaultAmount: data?.defaultAmount ?? 0,
    },
  })

  function onSubmit(values: assetCodeSchemaType) {
    startTransition(async () => {
      const result = data?.id
        ? await assetCodeUpdate(data.id, values)
        : await assetCodeStore(values)

      if (result.success) {
        form.reset()
        toast.success(result.message)
        router.push("/asset/code")
      } else {
        toast.error(result.message)
      }
    })
  }

  return (
    <form
      id="form"
      onSubmit={form.handleSubmit(onSubmit)}
      className="flex flex-col gap-8"
    >
      <FieldGroup>
        <Controller
          name="categoryId"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Asset Category</FieldLabel>
              <Select
                items={categoryItems}
                name={field.name}
                value={field.value || null}
                onValueChange={(value) => field.onChange(value ?? "")}
                required
                disabled={!categories.length}
              >
                <SelectTrigger
                  id={field.name}
                  aria-invalid={fieldState.invalid}
                  className="w-full"
                >
                  <SelectValue placeholder="Asset Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="code"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Code</FieldLabel>
              <Input
                {...field}
                id={field.name}
                aria-invalid={fieldState.invalid}
                placeholder="Code"
                autoComplete="off"
                required
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="name"
          control={form.control}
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
          name="defaultAmount"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Default Amount (IDR)</FieldLabel>
              <NumericFormat
                id={field.name}
                name={field.name}
                value={field.value}
                customInput={Input}
                thousandSeparator
                allowNegative={false}
                decimalScale={0}
                isAllowed={({ floatValue }) =>
                  floatValue === undefined || floatValue <= 2_000_000_000
                }
                onValueChange={({ floatValue }) =>
                  field.onChange(floatValue ?? 0)
                }
                aria-invalid={fieldState.invalid}
                aria-describedby={`${field.name}-hint`}
              />
              <p
                id={`${field.name}-hint`}
                className="text-sm text-muted-foreground"
              >
                Used as suggested amount for this asset code.
              </p>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
      </FieldGroup>

      <Field>
        <Button type="submit" id="form" disabled={isPending}>
          <LoadingSwap isLoading={isPending}>
            {data?.id ? "Update" : "Create"}
          </LoadingSwap>
        </Button>
      </Field>
    </form>
  )
}
