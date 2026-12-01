import type { DatabaseStatus } from './management-types'

/**
 * Server-only database status. Credentials (e.g. MYSQL_URL) must only ever be
 * read here on the server — never passed to client components.
 *
 * Flip `connected` to true only after a MySQL driver (e.g. mysql2) and the
 * write paths in app/data-management/actions.ts are implemented. Until then the
 * management interface runs in prototype mode and refuses every write.
 */
export function getDatabaseStatus(): DatabaseStatus {
  return {
    connected: false,
    message:
      'Prototype mode: the MySQL database is not connected yet. Records are read from a CSCP snapshot and no changes are saved.',
  }
}
