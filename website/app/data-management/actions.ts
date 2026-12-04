// The snapshot preview keeps writes disabled and can be served as static files.
import { getDatabaseStatus } from '@/lib/data/db'
import type { EntityKey, MutationResult } from '@/lib/data/management-types'

const WRITABLE: EntityKey[] = ['products', 'chemicals', 'companies', 'reports']
const MAX_FIELD_LENGTH = 500

function guard(entity: string, id?: string): MutationResult | null {
  if (!WRITABLE.includes(entity as EntityKey)) {
    return { ok: false, error: 'This section cannot be modified.' }
  }
  if (id?.startsWith('cscp-')) {
    return {
      ok: false,
      error: 'Imported CSCP source records are read-only and cannot be edited or deleted.',
    }
  }
  if (!getDatabaseStatus().connected) {
    return {
      ok: false,
      error: 'Not saved. The MySQL database is not connected yet, so this prototype cannot store changes.',
    }
  }
  return null
}

function validate(payload: Record<string, string>): MutationResult | null {
  for (const [key, value] of Object.entries(payload)) {
    if (typeof value !== 'string' || value.length > MAX_FIELD_LENGTH) {
      return { ok: false, error: `Invalid value for "${key}".` }
    }
  }
  return null
}

/**
 * Create or update a company-entered record. When MySQL is connected, run a
 * parameterized INSERT/UPDATE with origin = 'company_entered' and write an
 * activity_log row in the same transaction.
 */
export async function saveRecord(
  entity: string,
  payload: Record<string, string>,
  id?: string,
): Promise<MutationResult> {
  const blocked = guard(entity, id) ?? validate(payload)
  if (blocked) return blocked
  return { ok: false, error: 'Database write path is not implemented yet.' }
}

/**
 * Delete a company-entered record. When MySQL is connected, run a parameterized
 * DELETE restricted to origin = 'company_entered' and log the change.
 */
export async function deleteRecord(entity: string, id: string): Promise<MutationResult> {
  const blocked = guard(entity, id)
  if (blocked) return blocked
  return { ok: false, error: 'Database write path is not implemented yet.' }
}
