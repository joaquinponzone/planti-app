import { expect, mock, spyOn, test } from "bun:test"

// Ver el comentario de `admin.test.ts`: bun carga la variante del navegador.
const serverNavigation = await import("next/dist/client/components/navigation.react-server")
mock.module("next/navigation", () => serverNavigation)

const { ACTION_FAILED, runAction } = await import("@/lib/run-action")

test("sale bien: no hay error, devuelva algo o nada", async () => {
  expect(await runAction(async () => ({}))).toBeNull()
  expect(await runAction(async () => {})).toBeNull()
})

test("el error que devuelve la acción llega tal cual", async () => {
  expect(await runAction(async () => ({ error: "No encontramos esa planta" }))).toBe("No encontramos esa planta")
})

test("sin conexión devuelve un mensaje en vez de tirar", async () => {
  const log = spyOn(console, "error").mockImplementation(() => {})
  expect(await runAction(() => Promise.reject(new TypeError("Failed to fetch")))).toBe(ACTION_FAILED)
  log.mockRestore()
})

test("deja pasar el redirect al login y la 404 de Next", async () => {
  for (const interrupt of [() => serverNavigation.redirect("/login"), () => serverNavigation.notFound()]) {
    await expect(runAction(async () => interrupt())).rejects.toHaveProperty("digest")
  }
})
