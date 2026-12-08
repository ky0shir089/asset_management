import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { AssetMaintenanceDetail } from "@/data/maintenance"
import { Package } from "lucide-react"
import { EmptyState, InfoItem, priceFormatter, UserIdentity } from "./AssetDetailShared"

type OverviewProps = Pick<AssetMaintenanceDetail, "asset" | "currentHolder">

export function AssetOverviewCard({ asset, currentHolder }: OverviewProps) {
  return (
    <Card aria-labelledby="asset-overview-title">
      <CardHeader className="border-b">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-primary/10 p-2 text-primary">
            <Package className="size-5" aria-hidden="true" />
          </div>
          <div>
            <CardTitle>
              <h2 id="asset-overview-title">Kepemilikan Asset</h2>
            </CardTitle>
            <CardDescription>
              Lokasi dan pengguna asset saat ini.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <dl className="grid gap-3 sm:grid-cols-2">
          <InfoItem label="Lokasi outlet" value={asset.outletName} />
          {asset.purchasePrice !== null && (
            <InfoItem
              label="Harga beli"
              value={
                <span className="tabular-nums">
                  {priceFormatter.format(asset.purchasePrice)}
                </span>
              }
            />
          )}
        </dl>

        <section
          className="border-t pt-4"
          aria-labelledby="current-holder-title"
        >
          <h3 id="current-holder-title" className="mb-2 text-sm font-medium">
            Pengguna asset saat ini
          </h3>
          {currentHolder ? (
            <UserIdentity
              image={currentHolder.image}
              label="Pemegang terakhir yang sudah menerima asset"
              name={currentHolder.name}
            />
          ) : (
            <EmptyState>
              Asset belum diserahterimakan kepada pengguna.
            </EmptyState>
          )}
        </section>
      </CardContent>
    </Card>
  )
}
