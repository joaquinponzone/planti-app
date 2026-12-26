import { expect, test } from "bun:test"

import { groupBy } from "@/lib/group-by"

test("agrupa por cualquier nombre de ambiente, en el orden en que aparecen", () => {
  const names = ["Living", "constructor", "2", "__proto__", "toString", "1", "Living"]
  const groups = groupBy(names, (name) => name)
  expect([...groups.keys()]).toEqual(["Living", "constructor", "2", "__proto__", "toString", "1"])
  expect(groups.get("Living")).toHaveLength(2)
  expect(groups.get("constructor")).toEqual(["constructor"])
})
