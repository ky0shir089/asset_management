import type { rentInvoiceDetail } from "@/data/rent-billing"
import { Document, Page, Text, View } from "@react-pdf/renderer"
import { styles } from "./RentInvoicePdfStyles"
import { RentInvoicePdfDetailsPage } from "./RentInvoicePdfDetailsPage"
import { RentInvoicePdfTotals } from "./RentInvoicePdfTotals"

type Invoice = NonNullable<rentInvoiceDetail>
type Item = Invoice["items"][number]
type Group = {
  code: string
  name: string
  rate: number
  quantity: number
  amount: number
}

function groupRentItems(items: Item[]) {
  const groups = new Map<string, Group>()
  for (const item of items) {
    if (item.itemType !== "RENT") continue
    const code = item.assetCode ?? "—"
    const name = item.assetCodeName ?? item.description
    const rate = item.rentAmount ?? 0
    const key = `${code}\0${rate}`
    const group = groups.get(key) ?? {
      code,
      name,
      rate,
      quantity: 0,
      amount: 0,
    }
    group.quantity += item.quantity
    group.amount += item.amount
    groups.set(key, group)
  }
  return [...groups.values()]
}

const money = (value: number) => `Rp ${value.toLocaleString("id-ID")}`
const date = (value: string) =>
  new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeZone: "Asia/Jakarta",
  }).format(new Date(`${value}T00:00:00Z`))

function InvoiceTable({ invoice }: { invoice: Invoice }) {
  const groups = groupRentItems(invoice.items)
  const additional = invoice.items.filter((item) => item.itemType !== "RENT")

  return (
    <View style={styles.table}>
      <View style={[styles.row, styles.heading]}>
        <Text style={[styles.cell, styles.description]}>Item Description</Text>
        <Text style={[styles.cell, styles.qty]}>Qty</Text>
        <Text style={[styles.cell, styles.rate]}>Rate</Text>
        <Text style={[styles.cell, styles.amount]}>Amount</Text>
      </View>
      {groups.map((group) => (
        <View
          key={`${group.code}-${group.name}-${group.rate}`}
          style={styles.row}
          wrap={false}
        >
          <Text style={[styles.cell, styles.description]}>
            {group.code} - {group.name}
          </Text>
          <Text style={[styles.cell, styles.qty]}>{group.quantity}</Text>
          <Text style={[styles.cell, styles.rate]}>{money(group.rate)}</Text>
          <Text style={[styles.cell, styles.amount]}>
            {money(group.amount)}
          </Text>
        </View>
      ))}
      {additional.map((item) => (
        <View key={item.id} style={styles.row} wrap={false}>
          <Text style={[styles.cell, styles.description]}>
            {item.description}
          </Text>
          <Text style={[styles.cell, styles.qty]}>{item.quantity}</Text>
          <Text style={[styles.cell, styles.rate]}>
            {money(item.unitAmount)}
          </Text>
          <Text style={[styles.cell, styles.amount]}>{money(item.amount)}</Text>
        </View>
      ))}
    </View>
  )
}

export function RentInvoicePdfDocument({ invoice }: { invoice: Invoice }) {
  const invoiceNo = invoice.invoiceNo ?? `Draft ${invoice.id}`
  const period = `${date(invoice.periodStart)} – ${date(invoice.periodEnd)}`

  return (
    <Document title={invoiceNo}>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.billTo}>
            <View style={styles.companyMeta}>
              <Text style={styles.company}>
                {invoice.issuer?.name ?? "PT Langgeng Sewa Artha"}
              </Text>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>NPWP</Text>
                <Text>: {invoice.issuer?.npwp ?? "—"}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Alamat</Text>
                <Text style={{ flex: 1 }}>
                  : {invoice.issuer?.address ?? "—"}
                </Text>
              </View>
            </View>
            <View style={styles.sellerRule} />
            <Text style={[styles.label, { marginBottom: 4 }]}>Bill to</Text>
            <Text style={styles.company}>{invoice.companyName}</Text>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>NPWP</Text>
              <Text>: {invoice.customerNpwp ?? "—"}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Alamat</Text>
              <Text style={{ flex: 1 }}>
                : {invoice.customerAddress ?? "—"}
              </Text>
            </View>
          </View>
          <View style={styles.invoiceMeta}>
            <Text style={styles.title}>Sales Invoice</Text>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Invoice No:</Text>
              <Text style={styles.metaValue}>{invoiceNo}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Invoice Date:</Text>
              <Text style={styles.metaValue}>{date(invoice.periodStart)}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Due Date:</Text>
              <Text style={styles.metaValue}>{date(invoice.dueDate)}</Text>
            </View>
          </View>
        </View>
        <View style={styles.rule} />
        <View style={styles.period}>
          <Text style={styles.label}>Billing period:</Text>
          <Text style={styles.periodValue}>{period}</Text>
        </View>
        <Text style={styles.section}>Rent summary</Text>
        <InvoiceTable invoice={invoice} />
        <RentInvoicePdfTotals invoice={invoice} />
      </Page>
      <RentInvoicePdfDetailsPage invoice={invoice} invoiceNo={invoiceNo} period={period} />
    </Document>
  )
}
