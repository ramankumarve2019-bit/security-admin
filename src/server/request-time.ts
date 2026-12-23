import { io } from "next/cache";

/**
 * Returns the current instant for request-time use.
 *
 * With Cache Components enabled, `new Date()` may not be read during
 * prerendering. Awaiting `io()` defers the read to request time, which
 * requires the calling component to sit inside a `<Suspense>` boundary.
 */
export async function requestNow(): Promise<Date> {
  await io();
  return new Date();
}
