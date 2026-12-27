import "server-only"

import { and, desc, eq, getTableColumns } from "drizzle-orm"

import { db } from "@/server/db"
import { plantDiagnoses, plants } from "@/server/db/schema"

/** Los que se muestran en el detalle. Los anteriores quedan guardados. */
const MAX_SHOWN = 10

export async function listDiagnoses(userId: string, plantId: string) {
  return db
    .select(getTableColumns(plantDiagnoses))
    .from(plantDiagnoses)
    .innerJoin(plants, eq(plants.id, plantDiagnoses.plantId))
    .where(and(eq(plantDiagnoses.plantId, plantId), eq(plants.userId, userId)))
    .orderBy(desc(plantDiagnoses.createdAt))
    .limit(MAX_SHOWN)
}
