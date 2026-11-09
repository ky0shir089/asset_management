import { rentInvoiceShow } from "@/data/rent-billing"
import { renderToBuffer } from "@react-pdf/renderer"
import type { DocumentProps } from "@react-pdf/renderer"
import { createElement, type ReactElement } from "react"
import { notFound } from "next/navigation"
import { RentInvoicePdfDocument } from "../../_components/RentInvoicePdfDocument"

export const runtime = "nodejs"

type Params = Promise<{ invoiceId: string }>

export async function GET(
  _request: Request,
  { params }: { params: Params }
) {
  const { invoiceId } = await params
  const invoice = await rentInvoiceShow(invoiceId)
  if (invoice.status === "DRAFT" || invoice.status === "CANCELLED") notFound()
  const document = createElement(RentInvoicePdfDocument, {
    invoice,
  }) as unknown as ReactElement<DocumentProps>
  const buffer = await renderToBuffer(document)
  const invoiceNo = invoice.invoiceNo ?? `Draft-${invoice.id}`
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="rent-invoice-${invoiceNo}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  })
}
