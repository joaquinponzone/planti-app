import { expect, test } from "bun:test"

import { safeFrom } from "@/lib/safe-redirect"

const SITE = "https://planti.casa"

test("las rutas internas pasan, con su query y su hash", () => {
  for (const path of ["/", "/plant/abc", "/?status=danger,warning", "/plant/abc/edit?x=1#notas"]) {
    expect(safeFrom(path)).toBe(path)
  }
})

test("ningún destino sale del sitio, tampoco con caracteres que el navegador descarta", () => {
  const attempts = [
    "//evil.com",
    "/\\evil.com",
    "/\t/evil.com",
    "/\n/evil.com",
    "/\r\n/evil.com",
    "/\t\\evil.com",
    "\t//evil.com",
    "/.//evil.com",
    "/x/..//evil.com",
    "//evil.com:99999", // ni siquiera es una URL válida
    "https://evil.com",
    "javascript:alert(1)",
    "evil.com",
    "",
  ]
  for (const from of attempts) {
    const target = safeFrom(from)
    expect(new URL(target, SITE).origin, JSON.stringify(from)).toBe(SITE)
    expect(target, JSON.stringify(from)).toBe("/")
  }
})

test("lo que no es texto va al inicio", () => {
  for (const from of [undefined, null, 3, ["/a", "/b"]]) expect(safeFrom(from)).toBe("/")
})
