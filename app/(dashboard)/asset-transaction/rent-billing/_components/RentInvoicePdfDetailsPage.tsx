import type { rentInvoiceDetail } from "@/data/rent-billing"
import { Page, Text, View } from "@react-pdf/renderer"
import { styles } from "./RentInvoicePdfStyles"

type Invoice = NonNullable<rentInvoiceDetail>

const money = (value: number) => `Rp ${value.toLocaleString("id-ID")}`

export function RentInvoicePdfDetailsPage({
  invoice,
  invoiceNo,
  period,
}: {
  invoice: Invoice
  invoiceNo: string
  period: string
}) {
  return (
    <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Invoice item details</Text>
        <Text style={[styles.label, { marginBottom: 14 }]}>
          {invoiceNo} · {period}
        </Text>
        <View style={styles.table}>
          <View style={[styles.row, styles.heading]}>
            <Text style={[styles.cell, { width: "16%" }]}>Asset code</Text>
            <Text style={[styles.cell, { width: "38%" }]}>
              Item description
            </Text>
            <Text style={[styles.cell, styles.qty]}>Qty</Text>
            <Text style={[styles.cell, { width: "20%", textAlign: "right" }]}>
              Unit price
            </Text>
            <Text style={[styles.cell, { width: "16%", textAlign: "right" }]}>
              Amount
            </Text>
          </View>
          {invoice.items.map((item) => (
            <View key={item.id} style={styles.row} wrap={false}>
              <Text style={[styles.cell, { width: "16%" }]}>
                {item.assetCode ?? item.assetNumber ?? "—"}
              </Text>
              <Text style={[styles.cell, { width: "38%" }]}>
                {item.assetCodeName ? `${item.assetCodeName} · ` : ""}
                {item.description}
                {item.serialNumber ? ` · SN: ${item.serialNumber}` : ""}
              </Text>
              <Text style={[styles.cell, styles.qty]}>{item.quantity}</Text>
              <Text style={[styles.cell, { width: "20%", textAlign: "right" }]}>
                {money(item.unitAmount)}
              </Text>
              <Text style={[styles.cell, { width: "16%", textAlign: "right" }]}>
                {money(item.amount)}
              </Text>
            </View>
          ))}
        </View>
        <View
          style={[
            styles.grandTotal,
            { width: "46%", alignSelf: "flex-end", marginTop: 16 },
          ]}
        >
          <Text>Total Invoice:</Text>
          <Text>{money(invoice.total)}</Text>
        </View>
    </Page>
  )
}
