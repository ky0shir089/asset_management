"use client"

import { Button } from "@/components/ui/button"
import { Field, FieldGroup } from "@/components/ui/field"
import { LoadingSwap } from "@/components/ui/loading-swap"
import type { menuShowType } from "@/data/menu"
import type { moduleOptionType } from "@/data/select"
import { menuSchema, type menuSchemaType } from "@/lib/formSchemas/menu-schema"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useTransition } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { menuStore, menuUpdate } from "../action"
import { MenuFormFields } from "./MenuFormFields"

interface MenuFormProps {
  data?: menuShowType
  modules: moduleOptionType[]
}

export default function MenuForm({ data, modules }: MenuFormProps) {
  const [isPending, startTransition] = useTransition()
  const router = useRouter()
  const form = useForm<menuSchemaType>({
    resolver: zodResolver(menuSchema),
    defaultValues: {
      moduleId: data?.moduleId || "",
      name: data?.name || "",
      path: data?.path || "",
      position: data?.position || 1,
      isActive: data?.isActive ?? true,
      key: data?.key || "",
    },
  })

  function onSubmit(values: menuSchemaType) {
    startTransition(async () => {
      const result = data?.id
        ? await menuUpdate(data.id, values)
        : await menuStore(values)

      if (result.success) {
        form.reset()
        toast.success(result.message)
        router.push("/setup-aplikasi/menu")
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
        <MenuFormFields form={form} modules={modules} />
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
