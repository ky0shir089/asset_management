"use server"

import { getAssetCodes as getAssetCodesImpl, getAssets as getAssetsImpl, assetLeaseStore as assetLeaseStoreImpl } from "./_lookup-store"
import { assetLeaseApprove as assetLeaseApproveImpl } from "./_lease-decisions"
import { assetLeaseReturn as assetLeaseReturnImpl } from "./_lease-return"
import { assetTransferStore as assetTransferStoreImpl } from "./_transfer-store"
import { assetLeaseReject as assetLeaseRejectImpl } from "./_lease-reject"
import { assetTransferReceive as assetTransferReceiveImpl } from "./_transfer-receive"
import type { assetTransferSchemaType } from "@/lib/formSchemas/asset-transfer-schema"

export async function getAssetCodes(categoryId: string) { return getAssetCodesImpl(categoryId) }
export async function getAssets(codeId: string) { return getAssetsImpl(codeId) }
export async function assetLeaseStore(formData: FormData) { return assetLeaseStoreImpl(formData) }
export async function assetLeaseApprove(formData: FormData) { return assetLeaseApproveImpl(formData) }
export async function assetLeaseReturn(formData: FormData) { return assetLeaseReturnImpl(formData) }
export async function assetTransferStore(values: assetTransferSchemaType) { return assetTransferStoreImpl(values) }
export async function assetLeaseReject(formData: FormData) { return assetLeaseRejectImpl(formData) }
export async function assetTransferReceive(formData: FormData) { return assetTransferReceiveImpl(formData) }
