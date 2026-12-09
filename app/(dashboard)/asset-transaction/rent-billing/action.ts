"use server"

import { rentInvoiceCreateDraft as createDraft } from "./action-create-draft"
import { rentInvoiceUpdateDraft as updateDraft } from "./action-update-draft"
import { rentInvoiceIssue as issue } from "./action-issue"
import { rentInvoiceCancel as cancel } from "./action-cancel"
import { rentInvoiceRecordPayment as recordPayment } from "./action-record-payment"

export async function rentInvoiceCreateDraft(...args: Parameters<typeof createDraft>) {
  return createDraft(...args)
}

export async function rentInvoiceUpdateDraft(...args: Parameters<typeof updateDraft>) {
  return updateDraft(...args)
}

export async function rentInvoiceIssue(...args: Parameters<typeof issue>) {
  return issue(...args)
}

export async function rentInvoiceCancel(...args: Parameters<typeof cancel>) {
  return cancel(...args)
}

export async function rentInvoiceRecordPayment(...args: Parameters<typeof recordPayment>) {
  return recordPayment(...args)
}
