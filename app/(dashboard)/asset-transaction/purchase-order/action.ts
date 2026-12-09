"use server"

import { purchaseOrderStore as store } from "./action-store"
import { purchaseOrderUpdate as update } from "./action-update"

export async function purchaseOrderStore(...args: Parameters<typeof store>) {
  return store(...args)
}

export async function purchaseOrderUpdate(...args: Parameters<typeof update>) {
  return update(...args)
}
