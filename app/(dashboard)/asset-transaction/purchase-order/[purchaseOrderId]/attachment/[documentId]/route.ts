import { purchaseOrderShow } from "@/data/purchase-order"
import { readPurchaseOrderAttachment } from "@/lib/local-upload"
import { notFound } from "next/navigation"

export const runtime = "nodejs"

type Params = Promise<{ purchaseOrderId: string; documentId: string }>

export async function GET(_request: Request, { params }: { params: Params }) {
  const { purchaseOrderId, documentId } = await params
  const purchaseOrder = await purchaseOrderShow(purchaseOrderId)
  const document = purchaseOrder.documents.find(
    (item) => String(item.id) === documentId
  )
  if (!document) notFound()
  const file = await readPurchaseOrderAttachment(
    purchaseOrderId,
    purchaseOrder.createdAt,
    document.filePath
  )
  if (!file) notFound()

  return new Response(new Uint8Array(file.buffer), {
    headers: {
      "Content-Type": file.contentType,
      "Content-Disposition": `attachment; filename="${encodeURIComponent(document.fileName)}"; filename*=UTF-8''${encodeURIComponent(document.fileName)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  })
}
