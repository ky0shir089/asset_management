import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { rentInvoiceDetail } from "@/data/rent-billing"

type Invoice = NonNullable<rentInvoiceDetail>

type Props = {
  invoiceId: string
  payments: Invoice["payments"]
  onViewProof: (proof: { url: string; name: string }) => void
}

const money = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
})
const dateLabel = (value: string) =>
  new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeZone: "Asia/Jakarta",
  }).format(new Date(`${value}T00:00:00Z`))

export function RentInvoicePaymentHistory({
  invoiceId,
  payments,
  onViewProof,
}: Props) {
  return (
    <section className="space-y-3" aria-labelledby="payment-history-heading">
      <h2 id="payment-history-heading" className="text-lg font-semibold">
        Payment history
      </h2>
      {payments.length ? (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead>Proof</TableHead>
                <TableHead>Receipt</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell>{dateLabel(payment.paidAt)}</TableCell>
                  <TableCell>{payment.method.replaceAll("_", " ")}</TableCell>
                  <TableCell>{payment.reference ?? "—"}</TableCell>
                  <TableCell>
                    {payment.proofPath ? (
                      <Button
                        type="button"
                        variant="link"
                        className="h-auto p-0"
                        onClick={() =>
                          onViewProof({
                            url: `/asset-transaction/rent-billing/${invoiceId}/payments/${payment.id}/proof`,
                            name: payment.proofName ?? "Payment proof",
                          })
                        }
                      >
                        {payment.proofName ?? "View proof"}
                      </Button>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell>
                    <a
                      href={`/asset-transaction/rent-billing/${invoiceId}/payments/${payment.id}/receipt`}
                      className="underline underline-offset-4"
                    >
                      Download receipt
                    </a>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {money.format(payment.amount)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <p className="rounded-lg border border-dashed p-5 text-sm text-muted-foreground">
          No payments recorded. Payments will appear here after billing admin
          records them.
        </p>
      )}
    </section>
  )
}
