import { afterEach, describe, expect, mock, test } from "bun:test"
import { APICallError } from "ai"
import { MockLanguageModelV4 } from "ai/test"
import { eq } from "drizzle-orm"

import { MAX_PHOTO_BYTES, type Diagnosis } from "@/lib/doctor"
import { MAX_PER_DAY, MAX_PER_MONTH, reserveUsage } from "@/server/ai/usage"
import { signSessionToken } from "@/server/auth/jwt"
import { db } from "@/server/db"
import { aiUsage, careActivities, plantDiagnoses, plants, users } from "@/server/db/schema"
import { diagnosePlant } from "@/server/doctor/diagnose"
import { listDiagnoses } from "@/server/doctor/queries"

import { createUser, DAY } from "./helpers"

// Igual que en admin.test.ts: la sesión de verdad, con una cookie de mentira.
let cookie: string | undefined
mock.module("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie ? { value: cookie } : undefined) }),
}))
const serverNavigation = await import("next/dist/client/components/navigation.react-server")
mock.module("next/navigation", () => serverNavigation)
const { diagnosePlant: diagnoseAction } = await import("@/app/(app)/actions")

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3])
const input = { photo: JPEG, light: "low" as const, notes: "Se le caen las hojas" }
const diagnosis: Diagnosis = {
  photoUsable: true,
  status: "attention",
  likelySpecies: "Potus",
  summary: "Le falta luz.",
  observations: ["Tallos largos"],
  problems: [{ name: "Falta de luz", confidence: "medium", evidence: "Está estirada" }],
  actions: ["Acercala a la ventana"],
  watchFor: ["Las hojas nuevas"],
  photoRequest: "",
}

/** Un modelo de mentira que contesta `text`, o tira `error`. */
function fakeModel({ text = JSON.stringify(diagnosis), error }: { text?: string; error?: Error } = {}) {
  return new MockLanguageModelV4({
    doGenerate: async () => {
      if (error) throw error
      return {
        content: [{ type: "text", text }],
        finishReason: { unified: "stop", raw: undefined },
        usage: {
          inputTokens: { total: 2000, noCache: 2000, cacheRead: undefined, cacheWrite: undefined },
          outputTokens: { total: 1000, text: 1000, reasoning: undefined },
        },
        warnings: [],
      }
    },
  })
}

async function createPlant(name = "Potus") {
  const user = await createUser()
  const [plant] = await db.insert(plants).values({ userId: user.id, name, location: "Living" }).returning()
  return { user, plant }
}
const usageOf = (userId: string) => db.select().from(aiUsage).where(eq(aiUsage.userId, userId))

/** Las fallas se anotan en la consola: acá se guardan para revisarlas. */
const originalError = console.error
let logged = ""
console.error = (...args: unknown[]) => {
  if (args[0] === "[planti doctor]") logged += args.join(" ")
  else originalError(...args)
}
afterEach(() => {
  cookie = undefined
  logged = ""
})

describe("análisis", () => {
  test("guarda el diagnóstico y lo que costó", async () => {
    const { user, plant } = await createPlant()
    const result = await diagnosePlant(user, plant.id, input, fakeModel())
    expect(result).toHaveProperty("id")

    const [saved] = await listDiagnoses(user.id, plant.id)
    expect(saved).toMatchObject({ status: "attention", light: "low", result: diagnosis })
    // 2000 × US$ 2 + 1000 × US$ 10, por millón: 0,014 dólares.
    expect(await usageOf(user.id)).toMatchObject([{ inputTokens: 2000, outputTokens: 1000, costMicros: 14_000 }])
  })

  test("el modelo recibe la foto, la luz y los cuidados, pero nada de la cuenta", async () => {
    const { user, plant } = await createPlant()
    await db.insert(plants).values({ userId: user.id, name: "Otra planta" })
    await db.insert(careActivities).values({ plantId: plant.id, type: "fertilized", notes: "Humus", performedAt: new Date() })
    const model = fakeModel()
    await diagnosePlant(user, plant.id, input, model)

    const message = model.doGenerateCalls[0].prompt.at(-1)!
    const sent = JSON.stringify(message.content)
    for (const text of ["Potus", "Living", "Poca luz", "Se le caen las hojas", "Fertilización", "Humus"]) expect(sent).toContain(text)
    for (const text of [user.email, user.id, plant.id, "Otra planta"]) expect(sent).not.toContain(text)
    expect((message.content as { type: string }[]).map((part) => part.type)).toEqual(["file", "text"])
  })

  test("una planta ajena no se analiza ni gasta cupo", async () => {
    const { plant } = await createPlant()
    const other = await createUser()
    const model = fakeModel()
    expect(await diagnosePlant(other, plant.id, input, model)).toHaveProperty("error")
    expect(model.doGenerateCalls).toHaveLength(0)
    expect(await usageOf(other.id)).toHaveLength(0)
  })

  test("el diagnóstico de una planta ajena no se lee, y se borra con la planta", async () => {
    const { user, plant } = await createPlant()
    await diagnosePlant(user, plant.id, input, fakeModel())
    expect(await listDiagnoses((await createUser()).id, plant.id)).toHaveLength(0)

    await db.delete(plants).where(eq(plants.id, plant.id))
    expect(await db.select().from(plantDiagnoses).where(eq(plantDiagnoses.plantId, plant.id))).toHaveLength(0)
    expect(await usageOf(user.id)).toHaveLength(1) // borrar la planta no devuelve cupo
  })
})

describe("cuando falla", () => {
  test("un rechazo del proveedor devuelve el cupo y no deja la foto ni las notas en el log", async () => {
    const { user, plant } = await createPlant()
    const error = new APICallError({
      message: "Invalid request",
      url: "https://example.test",
      requestBodyValues: { secreto: "foto en base64" },
      statusCode: 400,
      isRetryable: false,
    })
    expect(await diagnosePlant(user, plant.id, input, fakeModel({ error }))).toHaveProperty("error")
    expect(await usageOf(user.id)).toHaveLength(0)
    expect(logged).toContain("400")
    expect(logged).not.toContain("foto en base64")
  })

  test("una respuesta que no sirve se cobra igual, así que cuenta", async () => {
    const { user, plant } = await createPlant()
    expect(await diagnosePlant(user, plant.id, input, fakeModel({ text: "no es json" }))).toHaveProperty("error")
    expect(await usageOf(user.id)).toMatchObject([{ costMicros: 14_000 }])
    expect(await listDiagnoses(user.id, plant.id)).toHaveLength(0)
  })

  test("un corte sin respuesta deja el cupo usado: no sabemos si se cobró", async () => {
    const { user, plant } = await createPlant()
    expect(await diagnosePlant(user, plant.id, input, fakeModel({ error: new Error("timeout") }))).toHaveProperty("error")
    expect(await usageOf(user.id)).toMatchObject([{ costMicros: null }])
  })
})

describe("topes", () => {
  test("por día, también con pedidos simultáneos", async () => {
    const { user, plant } = await createPlant()
    const model = fakeModel()
    const results = await Promise.all(Array.from({ length: MAX_PER_DAY + 3 }, () => diagnosePlant(user, plant.id, input, model)))
    expect(results.filter((r) => "id" in r)).toHaveLength(MAX_PER_DAY)
    expect(model.doGenerateCalls).toHaveLength(MAX_PER_DAY)
  })

  test("por mes, y cada cuenta tiene el suyo", async () => {
    const [user, other] = [await createUser(), await createUser()]
    const old = new Date(Date.now() - 2 * DAY)
    await db.insert(aiUsage).values(
      Array.from({ length: MAX_PER_MONTH }, () => ({ userId: user.id, feature: "plant_doctor" as const, model: "x", createdAt: old })),
    )
    expect(await reserveUsage(user.id, "plant_doctor", "x")).toEqual({ ok: false, limit: "month" })
    expect((await reserveUsage(other.id, "plant_doctor", "x")).ok).toBe(true)
    // Cuando esos análisis cumplen 30 días, el cupo vuelve.
    expect((await reserveUsage(user.id, "plant_doctor", "x", Date.now() + 29 * DAY)).ok).toBe(true)
  })
})

describe("la acción", () => {
  async function signIn({ ai }: { ai: boolean }) {
    const { user, plant } = await createPlant()
    if (ai) await db.update(users).set({ aiAccessAt: new Date() }).where(eq(users.id, user.id))
    cookie = await signSessionToken({ sub: user.id, sv: user.sessionVersion })
    return { user, plant }
  }
  function form(photo: Blob | string) {
    const data = new FormData()
    data.set("photo", photo)
    return data
  }

  test("sin acceso a la IA no llega a analizar", async () => {
    const { user, plant } = await signIn({ ai: false })
    expect((await diagnoseAction(plant.id, form(new Blob([JPEG])))).error).toContain("no tiene acceso")
    expect(await usageOf(user.id)).toHaveLength(0)
  })

  test("rechaza lo que no es un JPEG o pesa de más, sin gastar cupo", async () => {
    const { user, plant } = await signIn({ ai: true })
    const bad = [new Blob(["<svg>"], { type: "image/jpeg" }), new Blob([JPEG, new Uint8Array(MAX_PHOTO_BYTES)]), new Blob([]), "texto"]
    for (const photo of bad) expect((await diagnoseAction(plant.id, form(photo))).error).toBeString()
    expect(await usageOf(user.id)).toHaveLength(0)
  })
})
