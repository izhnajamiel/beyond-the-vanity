import type { DatabaseStatus } from './management-types'

/** Status bundled with the static fallback. Live connectivity is reported by the API. */
export function getDatabaseStatus(): DatabaseStatus {
  return {
    connected: false,
    message:
      'Live data is unavailable. The records shown come from a bundled CSCP snapshot.',
  }
}
