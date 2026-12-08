import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Check, Clock3, MapPin, UserRound } from "lucide-react"
import { PhotoCarousel } from "@/components/photo-carousel"

type Transfer = { id: string; transferDate: string; outletName: string; status: string; assignedUserName: string; assignedUserImage: string | null; confirmedByName: string | null; confirmedByImage: string | null; receivedAt: Date | string | null; receiptPhotos: Array<{ id: string; path: string; name: string }> }

function initials(name: string) { return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() }
function formatReceiptTime(value: Date | string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "Unknown time"
  return new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" }).format(date)
}

export function TransferHistoryEntry({ transfer, index, total, assetNumber }: { transfer: Transfer; index: number; total: number; assetNumber: string }) {
  const received = transfer.status === "RECEIVED"
  const headingId = `transfer-${transfer.id}`
  return <li className="relative pb-6 pl-6 last:pb-0">
    <span className={`absolute -left-2.5 flex size-5 items-center justify-center rounded-full ring-4 ring-card ${received ? "bg-emerald-600 text-white dark:bg-emerald-500" : "bg-amber-500 text-amber-950"}`} aria-hidden="true">{received ? <Check className="size-3" /> : <Clock3 className="size-3" />}</span>
    <section className="rounded-lg border p-3 sm:p-4" aria-labelledby={headingId}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"><div><h4 id={headingId}><span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${received ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200" : "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200"}`}>Transfer {total - index} · {received ? "Received" : "Awaiting receipt"}</span></h4>
      <div className="mt-2 flex items-start gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" /><div><p className="font-medium">{transfer.outletName}</p><p className="text-xs text-muted-foreground">Destination outlet</p></div></div></div><time dateTime={transfer.transferDate} className="text-xs whitespace-nowrap text-muted-foreground">{transfer.transferDate}</time></div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2"><Person name={transfer.assignedUserName} image={transfer.assignedUserImage} label="Assigned to" />{transfer.confirmedByName && <Person name={transfer.confirmedByName} image={transfer.confirmedByImage} label="Confirmed by" />}</div>
      {transfer.receivedAt && <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><Clock3 className="size-3.5" aria-hidden="true" />Received {formatReceiptTime(transfer.receivedAt)}</p>}
      <div className="mt-4 border-t pt-3"><h5 className="mb-2 flex items-center gap-1.5 text-xs font-medium"><UserRound className="size-3.5 text-muted-foreground" aria-hidden="true" />Receipt photos</h5>{transfer.receiptPhotos.length ? <PhotoCarousel photos={transfer.receiptPhotos} label={`Receipt evidence for asset ${assetNumber}, transfer ${total - index}`} layout="inline" /> : <p className="text-xs text-muted-foreground">{received ? "No receipt photos recorded." : "Photos appear after assigned user confirms receipt."}</p>}</div>
    </section>
  </li>
}
function Person({ name, image, label }: { name: string; image: string | null; label: string }) {
  return <div className="flex items-center gap-2 rounded-md bg-muted/40 p-2.5"><Avatar size="sm" aria-hidden="true">{image && <AvatarImage src={image} alt="" />}<AvatarFallback>{initials(name)}</AvatarFallback></Avatar><div className="min-w-0"><p className="text-xs text-muted-foreground">{label}</p><p className="font-medium wrap-break-word">{name}</p></div></div>
}
