"use server"

import { revalidatePath } from "next/cache"

import { requireAdmin } from "@/lib/dal"
import { z } from "@/lib/zod"
import * as adminUsers from "@/server/admin/users"

const AiAccessSchema = z.object({ userId: z.uuid(), granted: z.boolean() })

/** Una acción se puede llamar sin pasar por la página: chequea el rol por su cuenta. */
export async function setAiAccess(input: { userId: string; granted: boolean }): Promise<{ error?: string }> {
  await requireAdmin()
  const parsed = AiAccessSchema.safeParse(input)
  if (!parsed.success || !(await adminUsers.setAiAccess(parsed.data.userId, parsed.data.granted))) {
    return { error: "No encontramos esa cuenta. Recargá la página." }
  }
  revalidatePath("/admin")
  return {}
}
