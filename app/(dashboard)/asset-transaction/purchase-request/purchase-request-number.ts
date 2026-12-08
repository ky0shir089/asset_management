import { db } from "@/drizzle/db"
import { companies, purchaseRequests } from "@/drizzle/schema"
import { eq, ilike, sql } from "drizzle-orm"

function getPurchaseRequestPeriod(date: string | Date) {
  if (date instanceof Date) {
    const year = date.getFullYear()
    const month = date.getMonth() + 1
    return {
      year,
      yearText: String(year).slice(-2),
      month,
      monthText: String(month).padStart(2, "0"),
    }
  }
  const [yearText, monthText] = date.split("-")
  const year = Number(yearText)
  const month = Number(monthText)
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    yearText.length !== 4 ||
    month < 1 ||
    month > 12
  )
    throw new Error("Invalid purchase request date")
  return {
    year,
    yearText: yearText.slice(-2),
    month,
    monthText: String(month).padStart(2, "0"),
  }
}

export async function generatePurchaseRequestNumber(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  input: { companyId: string; date: string | Date }
) {
  const [company] = await tx
    .select({ code: companies.code })
    .from(companies)
    .where(eq(companies.id, input.companyId))
    .for("update")
  if (!company?.code?.trim()) throw new Error("Company not found")
  const { yearText, monthText } = getPurchaseRequestPeriod(input.date)
  const prefix = `PR/${company.code.trim()}/${yearText}/${monthText}/`
  const yearScope = `PR/${company.code.trim()}/${yearText}/%`
  const [{ lastSequence }] = await tx
    .select({
      lastSequence:
        sql`coalesce(max(substring(${purchaseRequests.prNo} from '/([0-9]+)$')::numeric), 0)`.mapWith(
          Number
        ),
    })
    .from(purchaseRequests)
    .where(ilike(purchaseRequests.prNo, yearScope))
  return `${prefix}${String(lastSequence + 1).padStart(3, "0")}`
}
