"use client"

import { Button } from "@/components/ui/button"
import { Field, FieldGroup } from "@/components/ui/field"
import { LoadingSwap } from "@/components/ui/loading-swap"
import type { bankOptionType, geographyOptionType } from "@/data/select"
import type { supplierShowType } from "@/data/supplier"
import { supplierSchema, type supplierSchemaType } from "@/lib/formSchemas/supplier-schema"
import { zodResolver } from "@hookform/resolvers/zod"
import { Plus, Trash2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState, useTransition } from "react"
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { supplierStore, supplierUpdate } from "../action"
import { SupplierDetailsFields } from "./SupplierDetailsFields"
import { SupplierLocationFields } from "./SupplierLocationFields"
import { SupplierAccountFields } from "./SupplierAccountFields"

interface SupplierFormProps {
  data?: supplierShowType
  banks: bankOptionType[]
  provinces: geographyOptionType[]
  initialHierarchy?: { provinceId: string; regencyId: string; districtId: string }
  initialRegencies?: geographyOptionType[]
  initialDistricts?: geographyOptionType[]
  initialVillages?: geographyOptionType[]
}

export default function SupplierForm({ data, banks, provinces, initialHierarchy, initialRegencies = [], initialDistricts = [], initialVillages = [] }: SupplierFormProps) {
  const [isPending, startTransition] = useTransition()
  const [regencies, setRegencies] = useState(initialRegencies)
  const [districts, setDistricts] = useState(initialDistricts)
  const [villages, setVillages] = useState(initialVillages)
  const [loadingField, setLoadingField] = useState<"regency" | "district" | "village" | null>(null)
  const requestController = useRef<AbortController | null>(null)
  const router = useRouter()
  const form = useForm<supplierSchemaType>({
    resolver: zodResolver(supplierSchema),
    defaultValues: {
      name: data?.name || "", address: data?.address || "",
      provinceId: initialHierarchy?.provinceId || "", regencyId: initialHierarchy?.regencyId || "",
      districtId: initialHierarchy?.districtId || "", villageId: data?.villageId || 0,
      accounts: data?.accounts?.length ? data.accounts.map((account) => ({
        id: account.id, bankId: account.bankId, accountNo: account.accountNo, accountName: account.accountName,
      })) : [{ bankId: "", accountNo: "", accountName: "" }],
    },
  })
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "accounts", keyName: "fieldId" })
  const provinceId = useWatch({ control: form.control, name: "provinceId" })
  const regencyId = useWatch({ control: form.control, name: "regencyId" })
  const districtId = useWatch({ control: form.control, name: "districtId" })

  useEffect(() => () => requestController.current?.abort(), [])

  async function fetchOptions(field: "regency" | "district" | "village", params: URLSearchParams, setOptions: (options: geographyOptionType[]) => void) {
    requestController.current?.abort()
    const controller = new AbortController()
    requestController.current = controller
    setLoadingField(field)
    try {
      const response = await fetch(`/api/geography?${params}`, { signal: controller.signal })
      if (requestController.current !== controller) return
      if (!response.ok) throw new Error()
      setOptions(await response.json())
    } catch (error) {
      if ((error as Error).name !== "AbortError") {
        setOptions([])
        toast.error("Failed to load location options")
      }
    } finally {
      if (requestController.current === controller) setLoadingField(null)
    }
  }

  function onSubmit(values: supplierSchemaType) {
    startTransition(async () => {
      const result = data?.id ? await supplierUpdate(data.id, values) : await supplierStore(values)
      if (result.success) {
        form.reset()
        toast.success(result.message)
        router.push("/asset/supplier")
      } else toast.error(result.message)
    })
  }

  return (
    <form id="form" onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-8">
      <SupplierDetailsFields form={form} />
      <SupplierLocationFields
        form={form} provinces={provinces} regencies={regencies} districts={districts} villages={villages}
        loadingField={loadingField} provinceId={provinceId} regencyId={regencyId} districtId={districtId}
        onProvinceChange={(value) => {
          form.setValue("regencyId", ""); form.setValue("districtId", ""); form.setValue("villageId", 0)
          setRegencies([]); setDistricts([]); setVillages([])
          fetchOptions("regency", new URLSearchParams({ provinceId: value }), setRegencies)
        }}
        onRegencyChange={(value) => {
          form.setValue("districtId", ""); form.setValue("villageId", 0); setDistricts([]); setVillages([])
          fetchOptions("district", new URLSearchParams({ provinceId, regencyId: value }), setDistricts)
        }}
        onDistrictChange={(value) => {
          form.setValue("villageId", 0); setVillages([])
          fetchOptions("village", new URLSearchParams({ provinceId, regencyId, districtId: value }), setVillages)
        }}
      />
      <div className="rounded-lg border p-4">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div><h3 className="font-semibold">Bank Accounts</h3><p className="text-sm text-muted-foreground">Add one or more bank accounts for this supplier.</p></div>
          <Button type="button" variant="outline" size="sm" onClick={() => append({ bankId: "", accountNo: "", accountName: "" })}><Plus data-icon="inline-start" />Add Account</Button>
        </div>
        <FieldGroup className="flex flex-col gap-4">
          {fields.map((item, index) => <SupplierAccountFields key={item.fieldId} form={form} banks={banks} index={index} onRemove={() => remove(index)} canRemove={fields.length > 1} />)}
        </FieldGroup>
      </div>
      <Field><Button type="submit" disabled={isPending}><LoadingSwap isLoading={isPending}>{data?.id ? "Update" : "Create"}</LoadingSwap></Button></Field>
    </form>
  )
}
