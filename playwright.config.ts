import { defineConfig } from "@playwright/test"

const baseURL = process.env.E2E_BASE_URL
const roleMatrix = process.env.E2E_ROLE_MATRIX
const isolated = process.env.E2E_DATABASE_ISOLATED === "1"

if (isolated || roleMatrix) {
  const databaseURL = process.env.DATABASE_URL
  if (!databaseURL) {
    throw new Error("Configured E2E requires a local DATABASE_URL")
  }

  const database = new URL(databaseURL)
  const databaseHostOverrides = ["host", "hostaddr", "service"].some((key) =>
    database.searchParams.has(key)
  )
  if (
    !["postgres:", "postgresql:"].includes(database.protocol) ||
    !["localhost", "127.0.0.1", "::1", "[::1]"].includes(database.hostname) ||
    databaseHostOverrides
  ) {
    throw new Error(
      "Configured E2E requires local PostgreSQL; remote databases blocked"
    )
  }
}

if (baseURL) {
  const url = new URL(baseURL)
  if (
    url.protocol !== "http:" ||
    url.username ||
    url.password ||
    !["localhost", "127.0.0.1", "::1", "[::1]"].includes(url.hostname)
  ) {
    throw new Error(
      "E2E_BASE_URL must use local HTTP; production targets blocked"
    )
  }
}

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  outputDir: ".playwright/test-results",
  forbidOnly: true,
  retries: 0,
  reporter: "list",
  use: {
    baseURL,
    trace: "off",
    screenshot: "off",
    video: "off",
  },
})
