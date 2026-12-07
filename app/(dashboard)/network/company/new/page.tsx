import { BackButton } from "@/components/back-button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import FormSkeleton from "@/components/form-skeleton"
import { bankOptions } from "@/data/select"
import { Suspense } from "react"
import CompanyForm from "../_components/CompanyForm"

const RenderForm = async () => {
  const banks = await bankOptions()
  return <CompanyForm banks={banks} />
}

export default function CompanyNewPage() {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-4">
        <BackButton href="/network/company" />
        <CardTitle className="text-2xl">Create Company</CardTitle>
      </CardHeader>

      <CardContent>
        <Suspense fallback={<FormSkeleton />}>
          <RenderForm />
        </Suspense>
      </CardContent>
    </Card>
  )
}
