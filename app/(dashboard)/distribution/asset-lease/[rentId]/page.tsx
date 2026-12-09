import { BackButton } from "@/components/back-button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { assetLeaseShow } from "@/data/asset-lease"
import AssetLeaseDecisionActions from "../_components/AssetLeaseDecisionActions"
import AssetLeaseStatusBadge from "../_components/AssetLeaseStatusBadge"
import AssetLeaseDetailTable from "../_components/AssetLeaseDetailTable"
import AssetLeaseTransferHistorySection from "../_components/AssetLeaseTransferHistorySection"

type Params = Promise<{ rentId: string }>

function jakartaToday(): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
  const parts = Object.fromEntries(
    formatter
      .formatToParts(new Date())
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value])
  )
  return `${parts.year}-${parts.month}-${parts.day}`
}

function InfoItem({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-md border p-3">
      <p className="text-sm text-muted-foreground">{label}</p>
      <div className="mt-1 font-medium wrap-break-word">{value}</div>
    </div>
  )
}

export default async function AssetLeaseDetailPage({
  params,
}: {
  params: Params
}) {
  const { rentId } = await params
  const data = await assetLeaseShow(rentId)
  console.log(data);
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <BackButton href="/distribution/asset-lease" />
              <div className="space-y-1">
                <CardTitle className="text-2xl">
                  <h1 id="asset-lease-detail-title" tabIndex={-1}>
                    Asset Lease Detail
                  </h1>
                </CardTitle>
                <p className="font-medium">{data.rentNo}</p>
                <p className="text-sm text-muted-foreground">
                  {data.company?.name ?? "-"}
                </p>
              </div>
            </div>
            <AssetLeaseStatusBadge status={data.status} />
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {data.canDecide && (
            <div className="flex flex-col gap-4 rounded-lg border bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-muted-foreground">
                  Pending decision
                </p>
                <p className="font-semibold">{data.company?.name ?? "-"}</p>
              </div>
              <AssetLeaseDecisionActions
                id={data.id}
                status={data.status}
                rentDate={data.rentDate}
                defaultReceiveDate={jakartaToday()}
                details={data.details.map((detail) => ({
                  id: detail.id,
                  assetNumber: detail.asset.nomorAssets,
                  assetName:
                    detail.asset.poDetail?.prDetail?.assetCode?.name ?? "-",
                }))}
              />
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <InfoItem label="Lease Date" value={data.rentDate} />
            <InfoItem label="Receive Date" value={data.receiveDate ?? "-"} />
            <InfoItem label="Company" value={data.company?.name ?? "-"} />
            <InfoItem label="Note" value={data.note ?? "-"} />
            <InfoItem
              label="Status"
              value={<AssetLeaseStatusBadge status={data.status} />}
            />
            {data.status === "REJECTED" && (
              <div className="rounded-md border p-3 sm:col-span-2 lg:col-span-5">
                <p className="text-sm text-muted-foreground">
                  Rejection Reason
                </p>
                <p className="mt-1 font-medium wrap-break-word">
                  {data.reason ?? "-"}
                </p>
              </div>
            )}
          </div>
          <AssetLeaseDetailTable data={data} today={jakartaToday()} />
          <AssetLeaseTransferHistorySection data={data} />
        </CardContent>
      </Card>
    </div>
  )
}
