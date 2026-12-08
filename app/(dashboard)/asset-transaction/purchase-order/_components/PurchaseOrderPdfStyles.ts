import { StyleSheet } from "@react-pdf/renderer"

export const styles = StyleSheet.create({
  page: {
    padding: 32,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#09090b",
  },
  title: {
    fontSize: 18,
    marginBottom: 4,
    fontWeight: 700,
  },
  subtitle: {
    marginBottom: 16,
    color: "#71717a",
  },
  section: {
    marginBottom: 16,
  },
  orderInfo: {
    display: "flex",
    flexDirection: "row",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderStyle: "solid",
  },
  orderColumn: {
    width: "50%",
    padding: 10,
  },
  supplierColumn: {
    borderLeftWidth: 1,
    borderLeftColor: "#e4e4e7",
    borderLeftStyle: "solid",
  },
  sectionLabel: {
    color: "#71717a",
    fontSize: 8,
    marginBottom: 7,
  },
  infoRow: {
    display: "flex",
    flexDirection: "row",
    marginBottom: 5,
  },
  label: {
    width: "34%",
    color: "#71717a",
  },
  value: {
    width: "66%",
    fontWeight: 700,
  },
  supplierName: {
    fontSize: 11,
    fontWeight: 700,
    marginBottom: 2,
  },
  supplierDetail: {
    color: "#27272a",
    lineHeight: 1.3,
  },
  table: {
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderColor: "#e4e4e7",
    borderStyle: "solid",
  },
  row: {
    display: "flex",
    flexDirection: "row",
    borderBottomWidth: 1,
    borderColor: "#e4e4e7",
    borderStyle: "solid",
  },
  headerRow: {
    backgroundColor: "#f4f4f5",
    fontWeight: 700,
  },
  cell: {
    padding: 6,
    borderRightWidth: 1,
    borderColor: "#e4e4e7",
    borderStyle: "solid",
  },
  assetCell: {
    width: "25%",
  },
  specCell: {
    width: "35%",
  },
  qtyCell: {
    width: "10%",
    textAlign: "right",
  },
  moneyCell: {
    width: "15%",
    textAlign: "right",
  },
  summary: {
    marginTop: 12,
    marginLeft: "auto",
    width: "40%",
  },
  summaryRow: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  summaryTotal: {
    borderTopWidth: 1,
    borderColor: "#09090b",
    borderStyle: "solid",
    paddingTop: 6,
    fontWeight: 700,
  },
})
