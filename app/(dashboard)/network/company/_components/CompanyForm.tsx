"use client"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldContent,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { LoadingSwap } from "@/components/ui/loading-swap"
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { companyShowType } from "@/data/company"
import type { bankOptionType } from "@/data/select"
import {
  companySchema,
  companySchemaType,
} from "@/lib/formSchemas/company-schema"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useTransition } from "react"
import { Controller, useFieldArray, useForm } from "react-hook-form"
import { Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { companyStore, companyUpdate } from "../action"

interface CompanyFormProps {
  data?: companyShowType
  banks: bankOptionType[]
}

export default function CompanyForm({ data, banks }: CompanyFormProps) {
  const bankItems = banks.map((bank) => ({
    value: String(bank.id),
    label: bank.name,
  }))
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
      accounts: data?.accounts?.map((account) => ({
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
        <Controller
          name="talentaCompanyId"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Talenta Company ID</FieldLabel>
              <Input
                {...field}
                type="number"
                min={1}
                step={1}
                id={field.name}
                onChange={(event) => field.onChange(event.target.valueAsNumber)}
                aria-invalid={fieldState.invalid}
                placeholder="Talenta Company ID"
                autoComplete="off"
                required
                readOnly={Boolean(data?.id)}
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
          name="address"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Address</FieldLabel>
              <Input
                {...field}
                id={field.name}
                aria-invalid={fieldState.invalid}
                placeholder="Address"
                autoComplete="street-address"
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="npwp"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>NPWP</FieldLabel>
              <Input
                {...field}
                id={field.name}
                aria-invalid={fieldState.invalid}
                placeholder="NPWP"
                autoComplete="off"
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <section className="rounded-lg border p-4">
          <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-semibold">Bank Accounts</h3>
              <p className="text-sm text-muted-foreground">
                Add one or more bank accounts for this company.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                append({ bankId: "", accountNumber: "", accountName: "" })
              }
            >
              <Plus data-icon="inline-start" />
              Add Account
            </Button>
          </div>
          <div className="flex flex-col gap-4">
            {fields.map((item, index) => (
              <div
                key={item.fieldId}
                className="grid gap-4 rounded-md border p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-start"
              >
                <Controller
                  name={`accounts.${index}.bankId`}
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={field.name}>Bank</FieldLabel>
                      <Select
                        items={bankItems}
                        name={field.name}
                        value={field.value}
                        onValueChange={(value) => field.onChange(value ?? "")}
                        required
                        disabled={!banks.length}
                      >
                        <SelectTrigger
                          id={field.name}
                          aria-invalid={fieldState.invalid}
                          className="w-full"
                        >
                          <SelectValue placeholder="Select bank" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {banks.map((bank) => (
                              <SelectItem key={bank.id} value={String(bank.id)}>
                                {bank.name}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />
                <Controller
                  name={`accounts.${index}.accountNumber`}
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={field.name}>Account Number</FieldLabel>
                      <Input
                        {...field}
                        id={field.name}
                        aria-invalid={fieldState.invalid}
                        placeholder="Account Number"
                        autoComplete="off"
                        required
                      />
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />
                <Controller
                  name={`accounts.${index}.accountName`}
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={field.name}>Account Name</FieldLabel>
                      <Input
                        {...field}
                        id={field.name}
                        aria-invalid={fieldState.invalid}
                        placeholder="Account Name"
                        autoComplete="off"
                        required
                      />
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  className="mt-0 lg:mt-7"
                  onClick={() => remove(index)}
                  aria-label={`Remove bank account ${index + 1}`}
                >
                  <Trash2 />
                </Button>
              </div>
            ))}
          </div>
        </section>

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
