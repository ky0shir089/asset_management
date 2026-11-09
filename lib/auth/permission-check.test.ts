import assert from "node:assert/strict"
import { test } from "node:test"
import {
  hasPermission,
  hasPermissionBypassRole,
  hasSuperAdminRole,
} from "./permission-check.ts"

test("bypass roles match exact active role names", () => {
  assert.equal(hasPermissionBypassRole(["Super Administrator"]), true)
  assert.equal(hasPermissionBypassRole(["Administrator"]), true)
  assert.equal(hasPermissionBypassRole(["administrator"]), false)
  assert.equal(hasPermissionBypassRole(["Admin GA"]), false)
  assert.equal(hasPermissionBypassRole([]), false)
})

test("only Super Administrator gets data-scope bypass", () => {
  assert.equal(hasSuperAdminRole(["Super Administrator"]), true)
  assert.equal(hasSuperAdminRole(["Administrator"]), false)
  assert.equal(hasSuperAdminRole(["super administrator"]), false)
  assert.equal(hasSuperAdminRole([]), false)
})

test("bypass roles bypass missing permissions; others need exact grant", () => {
  assert.equal(hasPermission([], "asset-code:browse", true), true)
  assert.equal(hasPermission([], "asset-code:browse", false), false)
  assert.equal(
    hasPermission(["asset-code:browse"], "asset-code:browse", false),
    true
  )
  assert.equal(
    hasPermission(["asset-code:read"], "asset-code:browse", false),
    false
  )
})
