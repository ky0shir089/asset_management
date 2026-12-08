"use client"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldContent,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { LoadingSwap } from "@/components/ui/loading-swap"
import { Switch } from "@/components/ui/switch"
import type { companyShowType } from "@/data/company"
import type { bankOptionType } from "@/data/select"
import {
  companySchema,
  type companySchemaType,
} from "@/lib/formSchemas/company-schema"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useTransition } from "react"
import { Controller, useFieldArray, useForm } from "react-hook-form"
import { toast } from "sonner"
import { companyStore, companyUpdate } from "../action"
import { CompanyFormFields } from "./CompanyFormFields"

interface CompanyFormProps {
  data?: companyShowType
  banks: bankOptionType[]
}

export default function CompanyForm({ data, banks }: CompanyFormProps) {
  const [isPending, startTransition] = useTransition()
  const router = useRouter()
  const form = useForm<companySchemaType>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      talentaCompanyId: data?.talentaCompanyId ?? 0,
      name: data?.name || "",
      code: data?.code || "",
      address: data?.address || "",
      npwp: data?.npwp || "",
      accounts:
        data?.accounts?.map((account) => ({
          id: account.id,
          bankId: String(account.bankId),
          accountNumber: account.accountNumber,
          accountName: account.accountName,
        })) ?? [],
      isActive: data?.isActive ?? true,
    },
  })
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "accounts",
    keyName: "fieldId",
  })

  function onSubmit(values: companySchemaType) {
    startTransition(async () => {
      const result = data?.id
        ? await companyUpdate(data.id, values)
        : await companyStore(values)

      if (result.success) {
        form.reset()
        toast.success(result.message)
        router.push("/network/company")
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
        <CompanyFormFields
          form={form}
          banks={banks}
          fields={fields}
          append={append}
          remove={remove}
          isEditing={Boolean(data?.id)}
        />
        <Controller
          name="isActive"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Status</FieldLabel>
              <div className="flex items-center gap-2">
                <Switch
                  id={field.name}
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  aria-invalid={fieldState.invalid}
                  size="lg"
                />
                <span>{field.value ? "Active" : "Inactive"}</span>
              </div>
              <FieldContent>
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </FieldContent>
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
