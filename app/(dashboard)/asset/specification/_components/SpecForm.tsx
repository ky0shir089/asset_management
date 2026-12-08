"use client"

import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { LoadingSwap } from "@/components/ui/loading-swap"
import type { assetSpecShowType } from "@/data/asset-spec"
import {
  assetSpecSchema,
  type assetSpecSchemaType,
} from "@/lib/formSchemas/asset-spec-schema"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useTransition } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { assetSpecStore, assetSpecUpdate } from "../action"
import { SpecFormFields } from "./SpecFormFields"

interface SpecFormProps {
  data?: assetSpecShowType
}

export default function SpecForm({ data }: SpecFormProps) {
  const [isPending, startTransition] = useTransition()
  const router = useRouter()
  const form = useForm<assetSpecSchemaType>({
    resolver: zodResolver(assetSpecSchema),
    defaultValues: {
      codeId: data?.codeId || "",
      name: data?.name || "",
      type: data?.type ?? "TEXT",
      dataTable: data?.dataTable ?? "",
      isRequired: data?.isRequired ?? true,
      createable: data?.createable ?? false,
    },
  })

  // eslint-disable-next-line react-hooks/incompatible-library
  const selectedType = form.watch("type")

  function onSubmit(values: assetSpecSchemaType) {
    startTransition(async () => {
      const result = data?.id
        ? await assetSpecUpdate(data.id, values)
        : await assetSpecStore(values)

      if (result.success) {
        form.reset()
        toast.success(result.message)
        router.push("/asset/specification")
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
      <SpecFormFields
        control={form.control}
        setValue={form.setValue}
        selectedType={selectedType}
        data={data}
      />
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
