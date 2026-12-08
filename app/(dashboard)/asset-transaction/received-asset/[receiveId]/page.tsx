import { BackButton } from "@/components/back-button"
import { Badge } from "@/components/ui/badge"
import { getAssetMaintenanceDetail } from "@/data/maintenance"
import { receivedAssetShow } from "@/data/received-asset"
import { hasAnyActiveRole, isSuperAdmin } from "@/lib/auth/permission-query"
import { requireUser } from "@/data/require-user"
import {
  AssetLeaseHistory,
  AssetMaintenanceSection,
  AssetTransferHistory,
} from "@/app/(dashboard)/asset/list-asset/_components/AssetDetailSections"
import { AssetBillingHistory } from "@/app/(dashboard)/asset/list-asset/_components/AssetBillingHistory"
import type { receivedAssetShow as receivedAssetShowFn } from "@/data/received-asset"
import { ReceivedAssetOverview } from "./_components/ReceivedAssetOverview"
import { ReceivedAssetPhotos } from "./_components/ReceivedAssetPhotos"

type Params = Promise<{ receiveId: string }>
type ReceivedAsset = Awaited<ReturnType<typeof receivedAssetShowFn>>

export default async function ReceivedAssetDetailPage({
  params,
}: {
  params: Params
}) {
  const { receiveId } = await params
  const data: ReceivedAsset = await receivedAssetShow(receiveId)
  const user = await requireUser()
  const [superAdmin, canViewHistory] = await Promise.all([
    isSuperAdmin(user.id),
    hasAnyActiveRole(user.id, ["Administrator", "Admin GA"]),
  ])
  const history = await getAssetMaintenanceDetail(receiveId)
  const assetCode = data.poDetail?.prDetail?.assetCode
  const company = data.poDetail?.purchaseOrder?.purchaseRequest?.company

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6">
      <header className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3 sm:gap-4">
          <BackButton href="/asset-transaction/received-asset" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Asset {data.nomorAssets}
              </h1>
              {data.condition && (
                <Badge variant="secondary">{data.condition}</Badge>
              )}
              <Badge variant="outline">{data.status}</Badge>
            </div>
            <p className="wrap-break-words mt-1 text-sm text-muted-foreground">
              {assetCode
                ? `${assetCode.code} · ${assetCode.name}`
                : "Received Asset Detail"}
              {company ? ` · ${company.name}` : ""}
            </p>
          </div>
        </div>
      </header>

      <ReceivedAssetOverview data={data} />

      {superAdmin || canViewHistory ? (
        <>
          <AssetLeaseHistory leases={history.leases} />
          <AssetBillingHistory billingHistory={history.billingHistory} />
          <AssetTransferHistory transferHistory={history.transferHistory} />
        </>
      ) : null}
      <AssetMaintenanceSection
        maintenanceHistory={history.maintenanceHistory}
      />
      <ReceivedAssetPhotos data={data} />
    </main>
  )
}
