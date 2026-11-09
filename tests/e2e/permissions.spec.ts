import { expect, test } from "@playwright/test"

type RoleCase = {
  role: string
  username: string
  password: string
  allowedPath: string
  permissionPath: string
  apiProbePath: string
  expectedPermissionAccess: boolean
  expectedApiStatus: number
}

const baseURL = process.env.E2E_BASE_URL
const isolated = process.env.E2E_DATABASE_ISOLATED === "1"
const matrixInput = process.env.E2E_ROLE_MATRIX
const expectedRoles = process.env.E2E_EXPECTED_ROLES?.split(",")
  .map((role) => role.trim())
  .filter(Boolean)

if (!baseURL || !isolated || !matrixInput || !expectedRoles?.length) {
  test("role matrix requires isolated local E2E configuration", async () => {
    test.skip(
      true,
      "Set local E2E_BASE_URL, E2E_DATABASE_ISOLATED=1, E2E_EXPECTED_ROLES, and E2E_ROLE_MATRIX"
    )
  })
} else {
  const matrix = JSON.parse(matrixInput) as RoleCase[]
  const configuredRoles = matrix.map(({ role }) => role).sort()

  if (
    new Set(configuredRoles).size !== configuredRoles.length ||
    JSON.stringify(configuredRoles) !==
      JSON.stringify([...expectedRoles].sort()) ||
    !matrix.some(
      ({ role, expectedPermissionAccess }) =>
        role === "Super Administrator" && expectedPermissionAccess
    ) ||
    !matrix.some(
      ({ role, expectedPermissionAccess }) =>
        role === "Administrator" && expectedPermissionAccess
    ) ||
    !matrix.some(
      ({ role, expectedPermissionAccess }) =>
        !["Super Administrator", "Administrator"].includes(role) &&
        !expectedPermissionAccess
    ) ||
    matrix.some(
      ({
        role,
        username,
        password,
        allowedPath,
        permissionPath,
        apiProbePath,
        expectedApiStatus,
      }) =>
        !role ||
        !username ||
        !password ||
        !Number.isInteger(expectedApiStatus) ||
        expectedApiStatus < 100 ||
        expectedApiStatus > 599 ||
        [allowedPath, permissionPath, apiProbePath].some(
          (path) =>
            !path.startsWith("/") ||
            path.startsWith("//") ||
            path.includes("\\")
        )
    )
  ) {
    throw new Error(
      "E2E_ROLE_MATRIX must cover every expected role exactly once"
    )
  }

  for (const roleCase of matrix) {
    test(`permission routes for ${roleCase.role}`, async ({ page }) => {
      await page.goto("/login")
      const signIn = await page.evaluate(async ({ username, password }) => {
        const response = await fetch("/api/auth/sign-in/username", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username, password }),
        })
        return response.ok
      }, roleCase)
      expect(signIn).toBe(true)

      const allowedResponse = await page.goto(roleCase.allowedPath)
      expect(allowedResponse?.status()).toBeLessThan(400)
      await expect(page).not.toHaveURL(/\/(?:login|unauthorized)(?:\?|$)/)

      const permissionResponse = await page.goto(roleCase.permissionPath)
      if (roleCase.expectedPermissionAccess) {
        expect(permissionResponse?.status()).toBeLessThan(400)
        await expect(page).not.toHaveURL(/\/(?:login|unauthorized)(?:\?|$)/)
      } else {
        expect(permissionResponse?.status()).toBeGreaterThanOrEqual(300)
        expect(permissionResponse?.status()).toBeLessThan(400)
        await expect(page).toHaveURL(/\/unauthorized(?:\?|$)/)
      }

      const apiResponse = await page.request.get(roleCase.apiProbePath, {
        maxRedirects: 0,
      })
      expect(apiResponse.status()).toBe(roleCase.expectedApiStatus)
    })
  }
}
