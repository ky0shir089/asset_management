import { PhotoCarousel } from "@/components/photo-carousel"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import AssetLeaseReturnAction from "./AssetLeaseReturnAction"
import AssetLeaseTransferAction from "./AssetLeaseTransferAction"

type LeaseData = Awaited<ReturnType<typeof import("@/data/asset-lease").assetLeaseShow>>
const PHOTO_GROUPS = [["BEFORE", "Before lease"], ["APPROVE", "Approval"], ["REJECT", "Rejection"], ["RETURN", "Return"]] as const

export default function AssetLeaseDetailTable({ data, today }: { data: LeaseData; today: string }) {
  return (
    <section>
      <h2 className="mb-3 font-semibold">Lease Details</h2>
      <div className="overflow-x-auto rounded-md border">
        <Table className="min-w-3xl">
          <TableHeader><TableRow>
            <TableHead>Asset No</TableHead><TableHead>Asset Name</TableHead><TableHead>Start Date</TableHead><TableHead>End Date</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Amount</TableHead><TableHead>Photos</TableHead>
            {data.canTransfer && <TableHead>Transfer</TableHead>}{data.canReturn && <TableHead>Return</TableHead>}
          </TableRow></TableHeader>
          <TableBody>
            {data.details.length ? data.details.map((detail) => {
              const isReturned = Boolean(detail.dateEnd)
              const hasPendingTransfer = detail.latestTransfer?.status === "PENDING"
              const minimumReturnDate = detail.latestTransfer?.transferDate && detail.latestTransfer.transferDate > (detail.dateStart ?? "") ? detail.latestTransfer.transferDate : (detail.dateStart ?? data.rentDate)
              const transferStatus = detail.latestTransfer?.status ?? detail.transferHistory[0]?.status
              return <TableRow key={detail.id}>
                <TableCell className="font-medium">{detail.asset?.nomorAssets ?? "-"}</TableCell>
                <TableCell className="font-medium">{detail.asset?.poDetail?.prDetail?.assetCode?.name ?? "-"}</TableCell>
                <TableCell>{detail.dateStart ?? "-"}</TableCell><TableCell>{detail.dateEnd ?? "-"}</TableCell>
                <TableCell>{transferStatus === "PENDING" ? "PENDING" : transferStatus === "RECEIVED" ? "DIGUNAKAN" : "-"}</TableCell>
                <TableCell className="text-right">{(detail.amount ?? 0).toLocaleString("id-ID")}</TableCell>
                <TableCell><div className="min-w-36 space-y-3">
                  {PHOTO_GROUPS.map(([type, label]) => {
                    const photos = detail.photos.filter((photo) => photo.type === type)
                    return photos.length ? <div key={type} className="space-y-1.5"><p className="text-xs font-medium text-muted-foreground">{label}</p><PhotoCarousel photos={photos} layout="inline" /></div> : null
                  })}
                  {!detail.photos.some((photo) => photo.type !== "RECEIVE") && <span className="text-muted-foreground">-</span>}
                </div></TableCell>
                {data.canTransfer && <TableCell>{!isReturned ? <AssetLeaseTransferAction rentId={data.id} rentDetailId={detail.id} assetNumber={detail.asset.nomorAssets} defaultTransferDate={today} currentOutlet={detail.asset.outlet} latestTransfer={detail.latestTransfer} outlets={data.transferOutlets} users={data.transferUsers} /> : <span className="text-xs text-muted-foreground">-</span>}</TableCell>}
                {data.canReturn && <TableCell>{isReturned ? <span className="inline-flex rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">Returned</span> : <AssetLeaseReturnAction rentId={data.id} rentDetailId={detail.id} assetNumber={detail.asset.nomorAssets} defaultReturnDate={today} minimumReturnDate={minimumReturnDate} hasPendingTransfer={hasPendingTransfer} outlets={data.returnOutlets} />}</TableCell>}
              </TableRow>
            }) : <TableRow><TableCell colSpan={7 + (data.canTransfer ? 1 : 0) + (data.canReturn ? 1 : 0)} className="h-24 text-center">No lease details.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
    </section>
  )
}
