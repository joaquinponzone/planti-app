"use client"

import { Analytics as VercelAnalytics } from "@vercel/analytics/next"

import { withoutQuery } from "@/lib/analytics"

/** De cliente porque `beforeSend` es una función, y el layout es un Server Component. */
export function Analytics() {
  return <VercelAnalytics beforeSend={(event) => ({ ...event, url: withoutQuery(event.url) })} />
}
