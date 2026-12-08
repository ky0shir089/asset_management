import type { purchaseOrderShowType } from "@/data/purchase-order"
import { Document, Page, Text, View } from "@react-pdf/renderer"
import { styles } from "./PurchaseOrderPdfStyles"
import { PurchaseOrderPdfItems } from "./PurchaseOrderPdfItems"

type PurchaseOrderDetail = purchaseOrderShowType["details"][number]

interface PurchaseOrderPdfDocumentProps {
  data: purchaseOrderShowType
}

function formatText(value: string | null | undefined) {
  return value?.trim() ? value : "-"
}

function formatVillage(
  village: purchaseOrderShowType["supplier"]["village"] | null | undefined
) {
  if (!village) return "-"
  const parts = [
    village.name,
    village.district?.name,
    village.regency?.name,
    village.province?.name,
  ].filter(Boolean)
  const line = parts.length ? parts.join(", ") : "-"
  return village.postalCode ? `${line} ${village.postalCode}` : line
}

function formatPurchaseRequest(data: purchaseOrderShowType) {
  return data.purchaseRequest?.prNo ?? "-"
}

function calculateSubtotal(details: PurchaseOrderDetail[]) {
  return details.reduce((sum, detail) => sum + Number(detail.total ?? 0), 0)
}

function InfoRow({ label, value }: { label: string; value: string | number }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  )
}

export default function PurchaseOrderPdfDocument({
  data,
}: PurchaseOrderPdfDocumentProps) {
  const subtotal = calculateSubtotal(data.details)
  const shippingCost = Number(data.shippingCost ?? 0)
  const grandTotal = subtotal + shippingCost

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.section}>
          <Text style={styles.title}>Purchase Order</Text>
          <Text style={styles.subtitle}>{formatText(data.description)}</Text>
        </View>

        <View style={[styles.section, styles.orderInfo]}>
          <View style={styles.orderColumn}>
            <Text style={styles.sectionLabel}>ORDER DETAILS</Text>
            <InfoRow label="PO Number" value={data.poNo} />
            <InfoRow label="Date" value={data.date} />
            <InfoRow
              label="Purchase Request"
              value={formatPurchaseRequest(data)}
            />
            <InfoRow label="Status" value={data.status} />
          </View>

          <View style={[styles.orderColumn, styles.supplierColumn]}>
            <Text style={styles.sectionLabel}>SUPPLIER DETAILS</Text>
            <Text style={styles.supplierName}>
              {formatText(data.supplier?.name)}
            </Text>
            <Text style={styles.supplierDetail}>
              {formatText(data.supplier?.address)}
            </Text>
            <Text style={styles.supplierDetail}>
              {formatVillage(data.supplier?.village)}
            </Text>
            <Text style={styles.supplierDetail}>
              Nomor Rekening: {formatText(data.supplierAccount?.accountNo)}
            </Text>
          </View>
        </View>

        <PurchaseOrderPdfItems data={data} subtotal={subtotal} shippingCost={shippingCost} grandTotal={grandTotal} />
      </Page>
    </Document>
  )
}
