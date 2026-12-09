"use server"

import { purchaseRequestStore as store } from "./action-store"
import { purchaseRequestUpdate as update } from "./action-update"

export async function purchaseRequestStore(...args: Parameters<typeof store>) {
  return store(...args)
}

export async function purchaseRequestUpdate(...args: Parameters<typeof update>) {
  return update(...args)
}
