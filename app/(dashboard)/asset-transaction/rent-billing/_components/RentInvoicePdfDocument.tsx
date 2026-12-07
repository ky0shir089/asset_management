import { indonesianNumberWords } from "@/lib/indonesian-number-words"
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

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 9, color: "#09090b" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  billTo: { width: "52%" },
  companyMeta: { marginBottom: 8 },
  detailRow: { flexDirection: "row", marginBottom: 3 },
  detailLabel: { width: 48, color: "#71717a" },
  sellerRule: {
    borderBottomWidth: 1,
    borderColor: "#d4d4d8",
    marginTop: 8,
    marginBottom: 8,
  },
  invoiceMeta: { width: "44%", alignItems: "flex-end" },
  title: { fontSize: 20, fontWeight: 700, marginBottom: 8, color: "#09090b" },
  label: { color: "#71717a" },
  company: { fontSize: 11, fontWeight: 700, marginBottom: 4 },
  metaRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginBottom: 3,
  },
  metaLabel: { color: "#71717a", marginRight: 6 },
  metaValue: { fontWeight: 700 },
  rule: { borderBottomWidth: 1, borderColor: "#d4d4d8", marginBottom: 16 },
  period: { flexDirection: "row", marginBottom: 14 },
  periodValue: { fontWeight: 700, marginLeft: 4 },
  section: { fontSize: 11, fontWeight: 700, marginBottom: 7 },
  table: { borderTopWidth: 1, borderLeftWidth: 1, borderColor: "#d4d4d8" },
  row: { flexDirection: "row", borderBottomWidth: 1, borderColor: "#d4d4d8" },
  heading: { backgroundColor: "#f4f4f5", fontWeight: 700 },
  cell: { padding: 7, borderRightWidth: 1, borderColor: "#d4d4d8" },
  description: { width: "48%" },
  qty: { width: "10%", textAlign: "right" },
  rate: { width: "20%", textAlign: "right" },
  amount: { width: "22%", textAlign: "right" },
  bottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 18,
  },
  leftDetails: { width: "49%" },
  rightDetails: { width: "46%" },
  transferTitle: { fontSize: 10, fontWeight: 700, marginBottom: 5 },
  transferBox: {
    borderWidth: 1,
    borderColor: "#d4d4d8",
    backgroundColor: "#f4f4f5",
    padding: 8,
    marginBottom: 12,
  },
  transferRow: { flexDirection: "row", marginBottom: 4 },
  transferLabel: { width: 74, color: "#71717a" },
  transferValue: { flex: 1, fontWeight: 700 },
  noteBox: {
    borderWidth: 1,
    borderColor: "#d4d4d8",
    backgroundColor: "#f4f4f5",
    padding: 8,
    color: "#09090b",
  },
  totals: { width: "46%" },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  totalLabel: { color: "#71717a" },
  grandTotal: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 2,
    borderColor: "#09090b",
    paddingTop: 9,
    marginTop: 3,
    fontSize: 11,
    fontWeight: 700,
  },
  wordsBox: {
    borderWidth: 1,
    borderColor: "#d4d4d8",
    backgroundColor: "#f4f4f5",
    padding: 8,
    marginTop: 12,
  },
  wordsLabel: { color: "#71717a", textAlign: "right", fontWeight: 700 },
  wordsValue: {
    textAlign: "right",
    fontWeight: 700,
    fontStyle: "italic",
    marginTop: 3,
  },
  signature: {
    width: "100%",
    alignItems: "center",
    marginTop: 28,
  },
  signatureGreeting: { color: "#09090b", marginBottom: 6 },
  signatureCompany: { fontWeight: 700 },
  signatureSpace: { height: 54 },
  signatureName: {
    minWidth: 150,
    borderBottomWidth: 1,
    borderColor: "#71717a",
    textAlign: "center",
    paddingBottom: 4,
    fontWeight: 700,
  },
})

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
        <View style={styles.bottom}>
          <View style={styles.leftDetails}>
            <Text style={styles.transferTitle}>Tujuan Transfer</Text>
            <View style={styles.transferBox}>
              <View style={styles.transferRow}>
                <Text style={styles.transferLabel}>Bank</Text>
                <Text style={styles.transferValue}>
                  : {invoice.issuer?.bankName ?? "—"}
                </Text>
              </View>
              <View style={styles.transferRow}>
                <Text style={styles.transferLabel}>No. Rekening</Text>
                <Text style={styles.transferValue}>
                  : {invoice.issuer?.accountNumber ?? "—"}
                </Text>
              </View>
              <View style={[styles.transferRow, { marginBottom: 0 }]}>
                <Text style={styles.transferLabel}>Nama Rekening</Text>
                <Text style={styles.transferValue}>
                  : {invoice.issuer?.accountName ?? "—"}
                </Text>
              </View>
            </View>
            <Text style={[styles.section, { marginBottom: 6 }]}>Catatan</Text>
            <Text style={styles.noteBox}>
              {invoice.note ||
                "[Mohon cantumkan nomor invoice pada berita transfer.]"}
            </Text>
            <View style={styles.signature}>
              <Text style={styles.signatureGreeting}>Hormat kami,</Text>
              <Text style={styles.signatureCompany}>
                {invoice.issuer?.name ?? "PT Langgeng Sewa Artha"}
              </Text>
              <View style={styles.signatureSpace} />
              <Text style={styles.signatureName}>[Nama Lengkap]</Text>
            </View>
          </View>
          <View style={styles.rightDetails}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Subtotal:</Text>
              <Text>{money(invoice.subtotal)}</Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>PPN ({invoice.vatRate}%):</Text>
              <Text>{money(invoice.vatAmount)}</Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>
                PPh ({invoice.withholdingRate}%):
              </Text>
              <Text>-{money(invoice.withholdingAmount)}</Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Deposit deduction:</Text>
              <Text>-{money(invoice.depositDeduction)}</Text>
            </View>
            <View style={styles.grandTotal}>
              <Text>Total Invoice:</Text>
              <Text>{money(invoice.total)}</Text>
            </View>
            <View style={styles.wordsBox}>
              <Text style={styles.wordsLabel}>TERBILANG:</Text>
              <Text style={styles.wordsValue}>
                # {indonesianNumberWords(invoice.total)} Rupiah #
              </Text>
            </View>
          </View>
        </View>
      </Page>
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
    </Document>
  )
}
