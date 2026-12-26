import { expect, test } from "bun:test"

import { withoutQuery } from "@/lib/analytics"

test("a Analytics no llegan ni los tokens ni los emails de la URL", () => {
  expect(withoutQuery("https://planti.casa/reset-password?token=secreto")).toBe("https://planti.casa/reset-password")
  expect(withoutQuery("https://planti.casa/verify-email?email=ana%40test.dev#x")).toBe("https://planti.casa/verify-email")
  expect(withoutQuery("https://planti.casa/login#token=secreto?x")).toBe("https://planti.casa/login")
  expect(withoutQuery("https://planti.casa/plant/abc")).toBe("https://planti.casa/plant/abc")
})
