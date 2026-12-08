import { indonesianNumberWords } from "@/lib/indonesian-number-words"
import type { rentInvoiceDetail } from "@/data/rent-billing"
import { Text, View } from "@react-pdf/renderer"
import { styles } from "./RentInvoicePdfStyles"

type Invoice = NonNullable<rentInvoiceDetail>
const money = (value: number) => `Rp ${value.toLocaleString("id-ID")}`

export function RentInvoicePdfTotals({ invoice }: { invoice: Invoice }) {
  return (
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
  )
}
