import { BUILT_IN_CATEGORY } from './custom-statuses.ts'
import { mapStatus, statusLabel } from './types.ts'
import type { BeadColumn, StatusCategory } from './types.ts'

/** A status that can be shown as a board lane (column). */
export interface LaneStatus {
  name: string
  category: StatusCategory
  builtIn: boolean
}

/**
 * One column of the board, keyed by the status it shows. `tone` is the
 * built-in column whose colours it uses: its own for open, in_progress,
 * blocked and closed, otherwise the column its category maps to.
 */
export interface BoardColumn {
  key: string
  label: string
  tone: BeadColumn
  category: StatusCategory
}

/** The lanes a board shows until the user configures it. */
export const DEFAULT_LANES: readonly string[] = [
  'open',
  'in_progress',
  'blocked',
  'closed',
]

/**
 * Every status that can be a lane: bd's built-in statuses, then the custom
 * ones from `status.custom` in their configured order. Custom names that
 * repeat or shadow a built-in status are skipped.
 */
export function laneStatuses(
  custom: readonly { name: string; category: StatusCategory }[] = [],
): LaneStatus[] {
  const statuses: LaneStatus[] = Object.entries(BUILT_IN_CATEGORY).map(
    ([name, category]) => ({ name, category, builtIn: true }),
  )
  const seen = new Set(statuses.map((s) => s.name))
  for (const { name, category } of custom) {
    if (seen.has(name)) continue
    seen.add(name)
    statuses.push({ name, category, builtIn: false })
  }
  return statuses
}

/** The column a lane status renders as. */
export function laneColumn(status: LaneStatus): BoardColumn {
  return {
    key: status.name,
    label: statusLabel(status.name),
    tone: mapStatus({
      status: status.name,
      status_category: status.category,
    }).column,
    category: status.category,
  }
}

/**
 * Board columns in lane order. Lanes that are not a known status (a custom
 * status since removed from `status.custom`, or one still loading) and
 * repeats are skipped.
 */
export function boardColumns(
  statuses: readonly LaneStatus[] = laneStatuses(),
  lanes: readonly string[] = DEFAULT_LANES,
): BoardColumn[] {
  const columns: BoardColumn[] = []
  for (const key of new Set(lanes)) {
    const status = statuses.find((s) => s.name === key)
    if (status) columns.push(laneColumn(status))
  }
  return columns
}

/**
 * The column a bead sits in: its status's own lane when there is one,
 * otherwise the built-in column `mapStatus` picks for it (a custom status by
 * its category, deferred and pinned in Open, hooked in In progress). Null
 * when that column is not shown either; the board then leaves the bead out.
 */
export function boardColumnOf(
  bead: { status: string; status_category?: StatusCategory },
  columns: readonly BoardColumn[],
): string | null {
  if (columns.some((c) => c.key === bead.status)) return bead.status
  const fallback = mapStatus(bead).column
  return columns.some((c) => c.key === fallback) ? fallback : null
}

/** Beads by column key; every column gets a list, possibly empty. */
export function groupByBoardColumn<
  T extends { status: string; status_category?: StatusCategory },
>(
  beads: readonly T[],
  columns: readonly BoardColumn[],
  compare?: (a: T, b: T) => number,
): Record<string, T[]> {
  const grouped: Record<string, T[]> = {}
  for (const c of columns) grouped[c.key] = []
  for (const b of beads) {
    const key = boardColumnOf(b, columns)
    if (key !== null) grouped[key].push(b)
  }
  if (compare) for (const c of columns) grouped[c.key].sort(compare)
  return grouped
}
