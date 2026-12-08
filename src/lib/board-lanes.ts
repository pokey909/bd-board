const PREFIX = 'bdb.board-lanes.v2:'

/**
 * The board's lanes (which statuses get a column, in order) are a per-device
 * view preference, so they live in localStorage per project rather than in
 * bd. Null means "not configured": the board shows its default lanes. An
 * empty or malformed value reads as not configured too.
 */
export function parseStoredLanes(raw: string | null): string[] | null {
  if (!raw) return null
  try {
    const value: unknown = JSON.parse(raw)
    if (!Array.isArray(value)) return null
    const lanes = [
      ...new Set(value.filter((v): v is string => typeof v === 'string')),
    ]
    return lanes.length > 0 ? lanes : null
  } catch {
    return null
  }
}

/** localStorage throws under file:// and in sandboxed frames; that reads as not configured. */
export function getStoredLanes(project: string): string[] | null {
  try {
    return parseStoredLanes(localStorage.getItem(PREFIX + project))
  } catch {
    return null
  }
}

/** Null clears the setting, so the board goes back to its default lanes. */
export function setStoredLanes(project: string, lanes: string[] | null): void {
  try {
    if (lanes && lanes.length > 0) {
      localStorage.setItem(PREFIX + project, JSON.stringify(lanes))
    } else {
      localStorage.removeItem(PREFIX + project)
    }
  } catch {
    // Ignore: lanes are a convenience; the board falls back to its defaults.
  }
}
