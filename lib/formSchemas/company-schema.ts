import z from "zod"
import { integerIdStringSchema } from "./id-schema"

export const companySchema = z.object({
  talentaCompanyId: z.number().positive(),
  name: z.string().min(1),
  code: z.string().min(1),
  address: z.string().max(255),
  npwp: z.string().max(255),
  accounts: z
    .array(
      z.object({
        id: integerIdStringSchema.optional(),
        bankId: integerIdStringSchema,
        accountNumber: z.string().min(1).max(255),
        accountName: z.string().min(1).max(255),
      })
    ),
  isActive: z.boolean(),
})
export type companySchemaType = z.infer<typeof companySchema>
