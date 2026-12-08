"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { purchaseOrderShowType } from "@/data/purchase-order"
import { MAX_PO_ATTACHMENT_SIZE_BYTES, MAX_PO_ATTACHMENT_SIZE_MB } from "@/lib/upload-constants"
import { FileText, Upload, X } from "lucide-react"

interface Props { data?: purchaseOrderShowType; attachments: File[]; setAttachments: (files: File[] | ((current: File[]) => File[])) => void; attachmentError: string; setAttachmentError: (error: string) => void }

export default function PurchaseOrderAttachments({ data, attachments, setAttachments, attachmentError, setAttachmentError }: Props) {
  return (
    <div className="space-y-3 rounded-lg border p-4">
      <div>
        <h3 className="font-semibold">Purchase Order Attachment</h3>
        <p id="attachment-help" className={attachmentError ? "text-sm text-destructive" : "text-sm text-muted-foreground"} aria-live="polite" role={attachmentError ? "alert" : undefined}>
          {attachmentError || `Upload multiple PDF documents, up to ${MAX_PO_ATTACHMENT_SIZE_MB} MB each.`}
        </p>
      </div>
      <div className="space-y-2">
        {attachments.map((file, index) => <div key={`${file.name}-${file.lastModified}-${index}`} className="flex flex-wrap items-center justify-between gap-3 rounded-md border bg-muted/40 p-3">
          <div className="flex min-w-0 items-center gap-2"><FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" /><span className="truncate text-sm font-medium">{file.name}</span><span className="shrink-0 text-sm text-muted-foreground">{(file.size / (1024 * 1024)).toFixed(2)} MB</span></div>
          <Button type="button" variant="ghost" size="icon-lg" className="size-11" aria-label={`Remove ${file.name}`} onClick={() => { setAttachments((files) => files.filter((_, i) => i !== index)); setAttachmentError("") }}><X className="size-4" aria-hidden="true" /></Button>
        </div>)}
        {data?.documents.map((document) => <div key={document.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border bg-muted/40 p-3">
          <div className="flex min-w-0 items-center gap-2"><FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" /><span className="truncate text-sm font-medium">{document.fileName}</span></div>
          <a href={`/asset-transaction/purchase-order/${data.id}/attachment/${document.id}`} className="text-sm font-medium underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">Download PDF</a>
        </div>)}
        {!attachments.length && !data?.documents.length && <p className="text-sm text-muted-foreground">No document attached.</p>}
      </div>
      <label htmlFor="purchase-order-attachment" className="flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors focus-within:ring-2 focus-within:ring-ring hover:bg-muted">
        <Upload className="size-4" aria-hidden="true" />Choose PDFs
        <Input id="purchase-order-attachment" type="file" accept="application/pdf,.pdf" multiple className="sr-only" aria-describedby="attachment-help" onChange={(event) => {
          const files = Array.from(event.currentTarget.files ?? [])
          if (!files.length) return
          const invalidType = files.some((file) => file.type !== "application/pdf" || !file.name.toLowerCase().endsWith(".pdf"))
          const tooLarge = files.some((file) => file.size > MAX_PO_ATTACHMENT_SIZE_BYTES)
          if (invalidType || tooLarge) {
            setAttachmentError(invalidType ? attachments.length ? "Choose PDF documents only. Previously selected files remain." : "Choose PDF documents only." : attachments.length ? `Each PDF must be no larger than ${MAX_PO_ATTACHMENT_SIZE_MB} MB. Previously selected files remain.` : `Each PDF must be no larger than ${MAX_PO_ATTACHMENT_SIZE_MB} MB.`)
            event.currentTarget.value = ""
            return
          }
          setAttachmentError("")
          setAttachments((current) => [...current, ...files])
          event.currentTarget.value = ""
        }} />
      </label>
    </div>
  )
}
