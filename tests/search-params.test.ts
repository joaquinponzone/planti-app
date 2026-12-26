import { expect, test } from "bun:test"

import { firstParam } from "@/lib/search-params"

test("un parámetro repetido usa el primer valor, y uno ausente sigue ausente", () => {
  expect(firstParam(["a@x.com", "b@x.com"])).toBe("a@x.com")
  expect(firstParam("a@x.com")).toBe("a@x.com")
  expect(firstParam(undefined)).toBeUndefined()
})
