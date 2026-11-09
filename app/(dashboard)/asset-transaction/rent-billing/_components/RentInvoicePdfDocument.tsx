import type { rentInvoiceDetail } from "@/data/rent-billing"
import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer"

type Invoice = NonNullable<rentInvoiceDetail>
type Item = Invoice["items"][number]
type Group = {
  code: string
  name: string
  rate: number
  quantity: number
  amount: number
}

const styles = StyleSheet.create({
  page: { padding: 36, fontSize: 9, color: "#09090b" },
  header: { flexDirection: "row", justifyContent: "space-between", marginBottom: 20 },
  title: { fontSize: 20, fontWeight: 700, marginBottom: 6 },
  muted: { color: "#71717a", marginBottom: 4 },
  section: { fontSize: 12, fontWeight: 700, marginTop: 12 },
  table: { borderTopWidth: 1, borderLeftWidth: 1, borderColor: "#d4d4d8", marginTop: 10 },
  row: { flexDirection: "row", borderBottomWidth: 1, borderColor: "#d4d4d8" },
  heading: { backgroundColor: "#f4f4f5", fontWeight: 700 },
  cell: { padding: 6, borderRightWidth: 1, borderColor: "#d4d4d8" },
  asset: { width: "32%" },
  description: { width: "34%" },
  qty: { width: "10%", textAlign: "right" },
  money: { width: "24%", textAlign: "right" },
  totals: { marginTop: 12, marginLeft: "55%" },
  total: { marginTop: 12, marginLeft: "60%", fontSize: 12, fontWeight: 700 },
})

const money = (value: number) => `Rp ${value.toLocaleString("id-ID")}`
const date = (value: string) =>
  new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeZone: "Asia/Jakarta",
  }).format(new Date(`${value}T00:00:00Z`))

function groupRentItems(items: Item[]) {
  const groups = new Map<string, Group>()
  for (const item of items) {
    if (item.itemType !== "RENT") continue
    const code = item.assetCode ?? "—"
    const name = item.assetCodeName ?? item.description
    const rate = item.rentAmount ?? 0
    const key = `${code}\0${rate}`
    const group = groups.get(key) ?? { code, name, rate, quantity: 0, amount: 0 }
    group.quantity += item.quantity
    group.amount += item.quantity * rate
    groups.set(key, group)
  }
  return [...groups.values()]
}

export function RentInvoicePdfDocument({ invoice }: { invoice: Invoice }) {
  const groups = groupRentItems(invoice.items)
  const additional = invoice.items.filter((item) => item.itemType !== "RENT")
  const invoiceNo = invoice.invoiceNo ?? `Draft ${invoice.id}`
  const period = `${date(invoice.periodStart)} – ${date(invoice.periodEnd)}`

  return (
    <Document title={invoiceNo}>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.muted}>Bill to</Text>
            <Text>{invoice.companyName}</Text>
          </View>
          <View>
            <Text style={styles.title}>Sales Invoice</Text>
            <Text>Invoice No: {invoiceNo}</Text>
            <Text>Invoice Date: {date(invoice.periodStart)}</Text>
            <Text>Due Date: {date(invoice.dueDate)}</Text>
          </View>
        </View>
        <Text style={styles.muted}>Billing period: {period}</Text>
        <Text style={styles.section}>Rent summary</Text>
        <View style={styles.table}>
          <View style={[styles.row, styles.heading]}>
            <Text style={[styles.cell, styles.asset]}>Asset code</Text>
            <Text style={[styles.cell, styles.qty]}>Qty</Text>
            <Text style={[styles.cell, styles.money]}>Rate</Text>
            <Text style={[styles.cell, styles.money]}>Amount</Text>
          </View>
          {groups.map((group) => (
            <View key={`${group.code}-${group.rate}`} style={styles.row} wrap={false}>
              <Text style={[styles.cell, styles.asset]}>{group.code} - {group.name}</Text>
              <Text style={[styles.cell, styles.qty]}>{group.quantity}</Text>
              <Text style={[styles.cell, styles.money]}>{money(group.rate)}</Text>
              <Text style={[styles.cell, styles.money]}>{money(group.amount)}</Text>
            </View>
          ))}
          {additional.map((item) => (
            <View key={item.id} style={styles.row} wrap={false}>
              <Text style={[styles.cell, styles.asset]}>{item.description}</Text>
              <Text style={[styles.cell, styles.qty]}>{item.quantity}</Text>
              <Text style={[styles.cell, styles.money]}>{money(item.unitAmount)}</Text>
              <Text style={[styles.cell, styles.money]}>{money(item.amount)}</Text>
            </View>
          ))}
        </View>
        <View style={styles.totals}>
          <Text style={styles.muted}>Subtotal: {money(invoice.subtotal)}</Text>
          <Text style={styles.muted}>PPN ({invoice.vatRate}%): {money(invoice.vatAmount)}</Text>
          <Text style={styles.muted}>PPh ({invoice.withholdingRate}%): -{money(invoice.withholdingAmount)}</Text>
          <Text style={styles.muted}>Deposit deduction: -{money(invoice.depositDeduction)}</Text>
        </View>
        <Text style={styles.total}>Total Invoice: {money(invoice.total)}</Text>
      </Page>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Invoice item details</Text>
        <Text style={styles.muted}>{invoiceNo} · {period}</Text>
        <View style={styles.table}>
          <View style={[styles.row, styles.heading]}>
            <Text style={[styles.cell, styles.asset]}>Asset code</Text>
            <Text style={[styles.cell, styles.description]}>Item description</Text>
            <Text style={[styles.cell, styles.qty]}>Qty</Text>
            <Text style={[styles.cell, styles.money]}>Unit price</Text>
            <Text style={[styles.cell, styles.money]}>Amount</Text>
          </View>
          {invoice.items.map((item) => (
            <View key={item.id} style={styles.row} wrap={false}>
              <Text style={[styles.cell, styles.asset]}>{item.assetCode ?? item.assetNumber ?? "—"}</Text>
              <Text style={[styles.cell, styles.description]}>
                {item.assetCodeName ? `${item.assetCodeName} · ` : ""}{item.description}
                {item.serialNumber ? ` · SN: ${item.serialNumber}` : ""}
              </Text>
              <Text style={[styles.cell, styles.qty]}>{item.quantity}</Text>
              <Text style={[styles.cell, styles.money]}>{money(item.unitAmount)}</Text>
              <Text style={[styles.cell, styles.money]}>{money(item.amount)}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.total}>Total Invoice: {money(invoice.total)}</Text>
      </Page>
    </Document>
  )
}
