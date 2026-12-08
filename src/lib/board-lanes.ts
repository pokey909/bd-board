const PREFIX = 'bdb.status-lanes.v1:'

/**
 * Which custom statuses get their own board column is a per-device view
 * preference, so it lives in localStorage per project rather than in bd.
 * Anything that is not a list of strings reads as "none".
 */
export function parseStoredLanes(raw: string | null): string[] {
  if (!raw) return []
  try {
    const value: unknown = JSON.parse(raw)
    if (!Array.isArray(value)) return []
    return [...new Set(value.filter((v): v is string => typeof v === 'string'))]
  } catch {
    return []
  }
}

/** localStorage throws under file:// and in sandboxed frames; that reads as "none". */
export function getStoredLanes(project: string): string[] {
  try {
    return parseStoredLanes(localStorage.getItem(PREFIX + project))
  } catch {
    return []
  }
}

export function setStoredLanes(project: string, lanes: string[]): void {
  try {
    if (lanes.length > 0) {
      localStorage.setItem(PREFIX + project, JSON.stringify(lanes))
    } else {
      localStorage.removeItem(PREFIX + project)
    }
  } catch {
    // Ignore: lanes are a convenience; the board falls back to the built-in columns.
  }
}
