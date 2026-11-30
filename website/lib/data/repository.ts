import { cscpSummary, type DashboardSummary } from './cscp-summary'

/**
 * Single data-access seam for the site. When the project's MySQL database is
 * connected, replace this body with parameterized queries (e.g. via mysql2)
 * that return the same DashboardSummary shape; no page code needs to change.
 */
export async function getDashboardSummary(): Promise<DashboardSummary> {
  return cscpSummary
}
