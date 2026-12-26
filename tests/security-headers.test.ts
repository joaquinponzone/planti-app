import { expect, test } from "bun:test"

import nextConfig from "../next.config.mjs"

test("todas las rutas llevan las cabeceras, y producción no habilita lo de desarrollo", async () => {
  const [rule] = await nextConfig.headers!()
  expect(rule.source).toBe("/(.*)")
  const headers = new Map(rule.headers.map((h) => [h.key, h.value]))
  expect(headers.get("X-Frame-Options")).toBe("DENY")
  expect(headers.get("X-Content-Type-Options")).toBe("nosniff")

  const csp = headers.get("Content-Security-Policy")!
  expect(csp).toContain("frame-ancestors 'none'")
  expect(csp).toContain("script-src 'self' 'unsafe-inline';")
  expect(csp).not.toContain("unsafe-eval")
})
