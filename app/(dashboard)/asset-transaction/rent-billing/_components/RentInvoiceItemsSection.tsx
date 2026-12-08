"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Fragment, type Dispatch, type SetStateAction } from "react"
import { NumericFormat } from "react-number-format"
import { RentInvoiceAdditionalCharge } from "./RentInvoiceAdditionalCharge"
import {
  money,
  type EditableItem,
  type ItemGroup,
} from "./rent-invoice-detail-types"

export function RentInvoiceItemsSection({
  itemGroups,
  canEdit,
  isPending,
  setItems,
  onSaveDraft,
  onAddAdditionalItem,
}: {
  itemGroups: ItemGroup[]
  canEdit: boolean
  isPending: boolean
  setItems: Dispatch<SetStateAction<EditableItem[]>>
  onSaveDraft: () => void
  onAddAdditionalItem: (description: string, amount: number) => void
}) {
  return (
    <section className="space-y-3" aria-labelledby="invoice-items-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="invoice-items-heading" className="text-lg font-semibold">
            Invoice items
          </h2>
          <p className="text-sm text-muted-foreground">
            Lease rates and adjustments for this billing period.
          </p>
        </div>
        {canEdit && (
          <Button onClick={onSaveDraft} disabled={isPending}>
            Save draft
          </Button>
        )}
      </div>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Asset code</TableHead>
              <TableHead className="text-right">Total qty</TableHead>
              <TableHead className="text-right">Rate</TableHead>
              <TableHead className="text-right">Total amount</TableHead>
              {canEdit && (
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {itemGroups.map((group) => (
              <Fragment key={group.key}>
                {group.label ? (
                  <TableRow>
                    <TableCell>{group.label}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {group.quantity}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {money.format(group.amount ?? 0)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {money.format(group.totalAmount)}
                    </TableCell>
                    {canEdit && <TableCell />}
                  </TableRow>
                ) : (
                  group.items.map(({ item, index }) => (
                    <TableRow key={item.id}>
                      <TableCell className="min-w-52 whitespace-normal">
                        {canEdit ? (
                          <Input
                            aria-label="Additional item description"
                            value={item.description}
                            onChange={(event) =>
                              setItems((current) =>
                                current.map((line, lineIndex) =>
                                  lineIndex === index
                                    ? {
                                        ...line,
                                        description: event.target.value,
                                      }
                                    : line
                                )
                              )
                            }
                          />
                        ) : (
                          item.description
                        )}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {item.quantity}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {canEdit ? (
                          <NumericFormat
                            customInput={Input}
                            thousandSeparator="."
                            decimalSeparator=","
                            decimalScale={0}
                            allowNegative={false}
                            isAllowed={({ floatValue }) =>
                              floatValue === undefined ||
                              floatValue <= 2_000_000_000
                            }
                            aria-label="Additional item amount"
                            className="min-w-32 text-right"
                            value={item.unitAmount}
                            onValueChange={({ floatValue }) =>
                              setItems((current) =>
                                current.map((line, lineIndex) =>
                                  lineIndex === index
                                    ? {
                                        ...line,
                                        unitAmount: floatValue ?? 0,
                                        amount: floatValue ?? 0,
                                      }
                                    : line
                                )
                              )
                            }
                          />
                        ) : (
                          money.format(item.unitAmount)
                        )}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {money.format(item.quantity * item.unitAmount)}
                      </TableCell>
                      {canEdit && (
                        <TableCell>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              setItems((current) =>
                                current.filter(
                                  (_, lineIndex) => lineIndex !== index
                                )
                              )
                            }
                          >
                            Remove
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </Fragment>
            ))}
          </TableBody>
        </Table>
      </div>
      {canEdit && <RentInvoiceAdditionalCharge onAdd={onAddAdditionalItem} />}
    </section>
  )
}
