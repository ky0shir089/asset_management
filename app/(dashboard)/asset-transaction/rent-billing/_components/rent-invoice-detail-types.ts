import type { rentInvoiceDetail } from "@/data/rent-billing"

export type Invoice = NonNullable<rentInvoiceDetail>
export type DraftItem = Invoice["items"][number]
export type EditableItem = Omit<
  DraftItem,
  "assetCodeId" | "assetCode" | "assetCodeName"
> & {
  assetCodeId?: string | null
  assetCode?: string | null
  assetCodeName?: string | null
}

export type ItemGroup = {
  key: string
  label: string | null
  amount: number | null
  quantity: number
  totalAmount: number
  items: Array<{ item: EditableItem; index: number }>
}

export type ProofPreview = {
  url: string
  name: string
}

export type ActionRunner = (
  action: () => Promise<{ success: boolean; message: string }>,
  onSuccess?: () => void
) => void

export const money = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
})

export const dateLabel = (value: string) =>
  new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeZone: "Asia/Jakarta",
  }).format(new Date(`${value}T00:00:00Z`))

export function groupInvoiceItems(items: EditableItem[]): ItemGroup[] {
  return items.reduce<ItemGroup[]>((groups, item, index) => {
    const isRentGroup = item.itemType === "RENT" && item.assetCodeId !== null
    const key = isRentGroup
      ? `${item.assetCode}:${item.rentAmount}`
      : `${item.id}:${index}`
    const group = isRentGroup
      ? groups.find((candidate) => candidate.key === key)
      : undefined
    if (group) {
      group.quantity += item.quantity
      group.totalAmount += item.quantity * (item.rentAmount ?? 0)
      group.items.push({ item, index })
    } else {
      groups.push({
        key,
        label: isRentGroup ? `${item.assetCode} - ${item.assetCodeName}` : null,
        amount: isRentGroup ? item.rentAmount : null,
        quantity: item.quantity,
        totalAmount: isRentGroup ? item.quantity * (item.rentAmount ?? 0) : 0,
        items: [{ item, index }],
      })
    }
    return groups
  }, [])
}
