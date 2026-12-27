import "server-only"

import { and, eq, gte, sql } from "drizzle-orm"

import { db } from "@/server/db"
import { aiUsage, type AiFeature } from "@/server/db/schema"

/**
 * Tope de llamadas a la IA por cuenta. Dar el acceso a mano (`users.aiAccessAt`)
 * dice quién puede usarla, no cuánto. Son ventanas móviles y no días de
 * calendario: así no dependen de la zona horaria.
 */
const DAY_MS = 24 * 60 * 60 * 1000
export const MONTH_DAYS = 30
export const MAX_PER_DAY = 5
export const MAX_PER_MONTH = 30

export type Reservation = { ok: true; id: string } | { ok: false; limit: "day" | "month" }

/**
 * Anota la llamada ANTES de hacerla. Contar y anotar es una sola sentencia, como
 * en `allowEmailRequest`: por separado, varios pedidos juntos pasarían todos.
 */
export async function reserveUsage(userId: string, feature: AiFeature, model: string, now = Date.now()): Promise<Reservation> {
  const id = crypto.randomUUID()
  const dayAgo = now - DAY_MS
  const used = (since: number) => sql`(
    select count(*) from ${aiUsage} where user_id = ${userId} and feature = ${feature} and created_at >= ${since}
  )`

  const { rowsAffected } = await db.run(sql`
    insert into ${aiUsage} (id, user_id, feature, model, created_at)
    select ${id}, ${userId}, ${feature}, ${model}, ${now}
    where ${used(dayAgo)} < ${MAX_PER_DAY} and ${used(now - MONTH_DAYS * DAY_MS)} < ${MAX_PER_MONTH}
  `)
  if (rowsAffected > 0) return { ok: true, id }

  const today = await db.$count(
    aiUsage,
    and(eq(aiUsage.userId, userId), eq(aiUsage.feature, feature), gte(aiUsage.createdAt, new Date(dayAgo))),
  )
  return { ok: false, limit: today >= MAX_PER_DAY ? "day" : "month" }
}

export async function recordUsage(id: string, usage: { inputTokens: number; outputTokens: number; costMicros: number }): Promise<void> {
  await db.update(aiUsage).set(usage).where(eq(aiUsage.id, id))
}

/** Devuelve el cupo de una llamada que el proveedor rechazó: no se cobró. */
export async function releaseUsage(id: string): Promise<void> {
  await db.delete(aiUsage).where(eq(aiUsage.id, id))
}
