"use server"

import { db } from "@/drizzle/db"
import { companies, companyAccounts } from "@/drizzle/schema"
import { requireUser } from "@/data/require-user"
import { authorizeAction } from "@/lib/auth/permission"
import {
  companySchema,
  companySchemaType,
} from "@/lib/formSchemas/company-schema"
import { and, eq } from "drizzle-orm"

export async function companyStore(values: companySchemaType) {
  const user = await requireUser()

  try {
    const permission = await authorizeAction("company:create")

    if (!permission.authorized) {
      return permission.response
    }

    const validation = companySchema.safeParse(values)

    if (!validation.success) {
      return {
        success: false,
        message: "Invalid form data",
      }
    }

    const { accounts, ...company } = validation.data

    await db.transaction(async (tx) => {
      const [createdCompany] = await tx
        .insert(companies)
        .values({ ...company, createdBy: user.id })
        .returning({ id: companies.id })

      if (accounts.length) {
        await tx.insert(companyAccounts).values(
          accounts.map(({ bankId, accountNumber, accountName }) => ({
            companyId: Number(createdCompany.id),
            bankId: Number(bankId),
            accountNumber,
            accountName,
            createdBy: user.id,
          }))
        )
      }
    })

    return {
      success: true,
      message: "Company created successfully",
    }
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Something went wrong",
    }
  }
}

export async function companyUpdate(id: string, values: companySchemaType) {
  const user = await requireUser()

  try {
    const permission = await authorizeAction("company:update")

    if (!permission.authorized) {
      return permission.response
    }

    const validation = companySchema.safeParse(values)

    if (!validation.success) {
      return {
        success: false,
        message: "Invalid form data",
      }
    }

    const { accounts, name, code, address, npwp, isActive } = validation.data

    await db.transaction(async (tx) => {
      const [updatedCompany] = await tx
        .update(companies)
        .set({ name, code, address, npwp, isActive, updatedBy: user.id })
        .where(eq(companies.id, id))
        .returning({ id: companies.id })

      if (!updatedCompany) {
        throw new Error("Company not found")
      }

      const existingAccounts = await tx.query.companyAccounts.findMany({
        columns: { id: true },
        where: eq(companyAccounts.companyId, Number(updatedCompany.id)),
      })
      const existingIds = new Set(existingAccounts.map((account) => account.id))
      const submittedIds = new Set(
        accounts
          .map((account) => account.id)
          .filter((accountId): accountId is string => Boolean(accountId))
      )
      const unknownIds = [...submittedIds].filter(
        (accountId) => !existingIds.has(accountId)
      )
      if (unknownIds.length) {
        throw new Error("Invalid company account")
      }
      const removedIds = existingAccounts
        .map((account) => account.id)
        .filter((accountId) => !submittedIds.has(accountId))
      const existingSubmittedAccounts = accounts.filter(
        (account): account is typeof account & { id: string } =>
          Boolean(account.id) && existingIds.has(account.id!)
      )
      const newAccounts = accounts.filter((account) => !account.id)

      await Promise.all(
        existingSubmittedAccounts.map((account) =>
          tx
            .update(companyAccounts)
            .set({
              bankId: Number(account.bankId),
              accountNumber: account.accountNumber,
              accountName: account.accountName,
              updatedBy: user.id,
            })
            .where(
              and(
                eq(companyAccounts.id, account.id),
                eq(companyAccounts.companyId, Number(updatedCompany.id))
              )
            )
        )
      )

      if (newAccounts.length) {
        await tx.insert(companyAccounts).values(
          newAccounts.map((account) => ({
            companyId: Number(updatedCompany.id),
            bankId: Number(account.bankId),
            accountNumber: account.accountNumber,
            accountName: account.accountName,
            createdBy: user.id,
          }))
        )
      }

      await Promise.all(
        removedIds.map((accountId) =>
          tx
            .delete(companyAccounts)
            .where(
              and(
                eq(companyAccounts.id, accountId),
                eq(companyAccounts.companyId, Number(updatedCompany.id))
              )
            )
        )
      )
    })

    return {
      success: true,
      message: "Company updated successfully",
    }
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Something went wrong",
    }
  }
}
