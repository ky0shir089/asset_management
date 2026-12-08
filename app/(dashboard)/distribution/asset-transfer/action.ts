"use server"

import { getStandaloneTransferOptionsAction } from "./get-options"
import { standaloneAssetTransferStoreAction } from "./store"
import type { standaloneAssetTransferSchemaType } from "@/lib/formSchemas/asset-transfer-schema"

export async function getStandaloneTransferOptions(companyId: string) {
  return getStandaloneTransferOptionsAction(companyId)
}

export async function standaloneAssetTransferStore(
  values: standaloneAssetTransferSchemaType
) {
  return standaloneAssetTransferStoreAction(values)
}
