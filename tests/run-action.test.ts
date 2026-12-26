import { describe, expect, mock, spyOn, test } from "bun:test"

// Ver el comentario de `admin.test.ts`: bun carga la variante del navegador.
const serverNavigation = await import("next/dist/client/components/navigation.react-server")
mock.module("next/navigation", () => serverNavigation)

const { ACTION_FAILED, rememberSubmitted, runAction, settleAction } = await import("@/lib/run-action")

const offline = () => Promise.reject(new TypeError("Failed to fetch"))

test("sale bien: no hay error, devuelva algo o nada", async () => {
  expect(await runAction(async () => ({}))).toBeNull()
  expect(await runAction(async () => {})).toBeNull()
})

test("el error que devuelve la acción llega tal cual", async () => {
  expect(await runAction(async () => ({ error: "No encontramos esa planta" }))).toBe("No encontramos esa planta")
})

test("sin conexión devuelve un mensaje en vez de tirar", async () => {
  const log = spyOn(console, "error").mockImplementation(() => {})
  expect(await runAction(offline)).toBe(ACTION_FAILED)
  log.mockRestore()
})

test("deja pasar el redirect al login y la 404 de Next", async () => {
  for (const interrupt of [() => serverNavigation.redirect("/login"), () => serverNavigation.notFound()]) {
    await expect(runAction(async () => interrupt())).rejects.toHaveProperty("digest")
  }
})

test("settleAction devuelve el resultado entero, no sólo el error", async () => {
  expect(await settleAction(async () => ({ result: { imported: 3 } }))).toEqual({ result: { imported: 3 } })
})

describe("formularios", () => {
  type State = { error?: string; message?: string }
  const formData = new FormData()
  formData.set("email", "ana@test.dev")
  formData.set("password", "secreta-123")

  test("sin conexión, el error queda en el formulario y no se pierde lo escrito", async () => {
    const log = spyOn(console, "error").mockImplementation(() => {})
    const submit = rememberSubmitted<State>(offline, ["email"])
    expect(await submit([{ message: "anterior" }, {}], formData)).toEqual([{ error: ACTION_FAILED }, { email: "ana@test.dev" }])
    log.mockRestore()
  })

  test("si la acción responde, su estado llega tal cual y recibe el anterior", async () => {
    const submit = rememberSubmitted<State>(async (prev, data) => ({ message: `${prev.message}, ${data.get("password")}` }), [])
    expect(await submit([{ message: "hola" }, {}], formData)).toEqual([{ message: "hola, secreta-123" }, {}])
  })

  test("el redirect de una acción que salió bien no se toma como falla", async () => {
    const submit = rememberSubmitted<State>(async () => serverNavigation.redirect("/"), ["email"])
    await expect(submit([{}, {}], formData)).rejects.toHaveProperty("digest")
  })
})
