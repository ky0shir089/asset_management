import type { purchaseOrderShowType } from "@/data/purchase-order"
import { Text, View } from "@react-pdf/renderer"
import { styles } from "./PurchaseOrderPdfStyles"

type Detail = purchaseOrderShowType["details"][number]

const formatCurrency = (value: number | null | undefined) =>
  (value ?? 0).toLocaleString("id-ID")

function formatAssetCode(detail: Detail) {
  const assetCode = detail.prDetail?.assetCode
  return assetCode ? `${assetCode.code} - ${assetCode.name}` : "-"
}

function formatSpecifications(detail: Detail) {
  const specifications = detail.prDetail?.specifications ?? []
  if (!specifications.length) return "-"
  return specifications
    .map((specification) => {
      const name = specification.spec?.name ?? "-"
      const value = specification.specValue ?? "-"
      return `${name}: ${value}`
    })
    .join("\n")
}

export function PurchaseOrderPdfItems({
  data,
  subtotal,
  shippingCost,
  grandTotal,
}: {
  data: purchaseOrderShowType
  subtotal: number
  shippingCost: number
  grandTotal: number
}) {
  return (
    <View style={styles.section}>
          <View style={styles.table}>
            <View style={[styles.row, styles.headerRow]}>
              <Text style={[styles.cell, styles.assetCell]}>Asset Code</Text>
              <Text style={[styles.cell, styles.specCell]}>Specifications</Text>
              <Text style={[styles.cell, styles.qtyCell]}>Qty</Text>
              <Text style={[styles.cell, styles.moneyCell]}>Price</Text>
              <Text style={[styles.cell, styles.moneyCell]}>Total</Text>
            </View>

            {data.details.length ? (
              data.details.map((detail) => (
                <View key={detail.id} style={styles.row} wrap={false}>
                  <Text style={[styles.cell, styles.assetCell]}>
                    {formatAssetCode(detail)}
                  </Text>
                  <Text style={[styles.cell, styles.specCell]}>
                    {formatSpecifications(detail)}
                  </Text>
                  <Text style={[styles.cell, styles.qtyCell]}>
                    {detail.quantity ?? 0}
                  </Text>
                  <Text style={[styles.cell, styles.moneyCell]}>
                    {formatCurrency(detail.price)}
                  </Text>
                  <Text style={[styles.cell, styles.moneyCell]}>
                    {formatCurrency(detail.total)}
                  </Text>
                </View>
              ))
            ) : (
              <View style={styles.row}>
                <Text style={styles.cell}>No order details.</Text>
              </View>
            )}
          </View>

          <View style={styles.summary}>
            <View style={styles.summaryRow}>
              <Text>Subtotal</Text>
              <Text>{formatCurrency(subtotal)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text>Shipping Cost</Text>
              <Text>{formatCurrency(shippingCost)}</Text>
            </View>
            <View style={[styles.summaryRow, styles.summaryTotal]}>
              <Text>Grand Total</Text>
              <Text>{formatCurrency(grandTotal)}</Text>
            </View>
          </View>
        </View>
  )
}
