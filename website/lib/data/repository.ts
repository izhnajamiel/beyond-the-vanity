import { cscpSummary, type DashboardSummary } from './cscp-summary'

/** Supplies the bundled CSCP snapshot for the static site export. */
export async function getDashboardSummary(): Promise<DashboardSummary> {
  return cscpSummary
}
