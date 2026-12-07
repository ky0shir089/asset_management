import { createEnv } from "@t3-oss/env-nextjs"
import { z } from "zod"

export const env = createEnv({
  server: {
    DATABASE_URL: z.url(),
    BETTER_AUTH_SECRET: z.string(),
    BETTER_AUTH_URL: z.url(),
    BETTER_AUTH_TRUSTED_ORIGINS: z
      .string()
      .default("")
      .transform((origins) =>
        origins
          .split(",")
          .map((origin) => origin.trim())
          .filter(Boolean)
      )
      .pipe(z.array(z.url())),
    MEKARI_API_BASE_URL: z.url(),
    MEKARI_API_CLIENT_ID: z.string(),
    MEKARI_API_CLIENT_SECRET: z.string(),
    FONNTE_TOKEN: z.string(),
    NEO_ENDPOINT: z.url().refine((endpoint) => {
      const url = new URL(endpoint)
      return (
        url.protocol === "https:" &&
        (url.hostname.endsWith(".neo.id") ||
          url.hostname === "s3-stage.biznetgio.net")
      )
    }, "NEO_ENDPOINT must use HTTPS and a Biznet Object Storage host"),
    NEO_ACCESS_KEY: z.string().min(1),
    NEO_SECRET: z.string().min(1),
    NEO_BUCKET: z.string().min(1),
  },
  client: {
    //
  },
  runtimeEnv: {
    DATABASE_URL: process.env.DATABASE_URL,
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
    BETTER_AUTH_TRUSTED_ORIGINS: process.env.BETTER_AUTH_TRUSTED_ORIGINS,
    MEKARI_API_BASE_URL: process.env.MEKARI_API_BASE_URL,
    MEKARI_API_CLIENT_ID: process.env.MEKARI_API_CLIENT_ID,
    MEKARI_API_CLIENT_SECRET: process.env.MEKARI_API_CLIENT_SECRET,
    FONNTE_TOKEN: process.env.FONNTE_TOKEN,
    NEO_ENDPOINT: process.env.NEO_ENDPOINT,
    NEO_ACCESS_KEY: process.env.NEO_ACCESS_KEY,
    NEO_SECRET: process.env.NEO_SECRET,
    NEO_BUCKET: process.env.NEO_BUCKET,
  },
})
