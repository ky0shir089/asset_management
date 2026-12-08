import type { assetLeaseShow } from "@/data/asset-lease"
import { TransferHistoryEntry } from "./AssetLeaseTransferHistory"

type LeaseData = Awaited<ReturnType<typeof assetLeaseShow>>

export default function AssetLeaseTransferHistorySection({ data }: { data: LeaseData }) {
  return <section aria-labelledby="transfer-history-title">
    <div className="mb-3"><h2 id="transfer-history-title" className="font-semibold">Transfer History</h2><p className="text-sm text-muted-foreground">Custody and receipt evidence for each leased asset.</p></div>
    <div className="space-y-4">{data.details.map((detail) => {
      const headingId = `asset-history-${detail.id}`
      const assetName = detail.asset.poDetail?.prDetail?.assetCode?.name ?? "-"
      return <article key={detail.id} className="overflow-hidden rounded-lg border bg-card" aria-labelledby={headingId}>
        <header className="border-b bg-muted/30 p-4"><p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Asset custody</p><div className="mt-1 flex min-w-0 flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-3"><h3 id={headingId} className="font-semibold wrap-break-word">{detail.asset.nomorAssets}</h3><p className="text-sm text-muted-foreground">{assetName}</p></div></header>
        <div className="p-4">{detail.transferHistory.length ? <ol className="relative ml-2 border-l" aria-label={`Transfer history for ${detail.asset.nomorAssets}`}>{detail.transferHistory.map((transfer, index) => <TransferHistoryEntry key={transfer.id} transfer={transfer} index={index} total={detail.transferHistory.length} assetNumber={detail.asset.nomorAssets} />)}</ol> : <div className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">No transfers recorded for this asset.</div>}</div>
      </article>
    })}</div>
  </section>
}
