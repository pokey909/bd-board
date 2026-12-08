import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'

import { DEFAULT_LANES, boardColumns, laneStatuses } from '@/lib/board-columns'
import { getStoredLanes, setStoredLanes } from '@/lib/board-lanes'
import { parseCustomStatuses } from '@/lib/custom-statuses'
import { getConfigFn } from '@/lib/server'

import type { BoardColumn, LaneStatus } from '@/lib/board-columns'

export interface BoardColumnsState {
  /** Columns to render, in lane order. */
  columns: BoardColumn[]
  /** Every status that can be a lane: built-in, then `status.custom`. */
  statuses: LaneStatus[]
  /** Lane keys in order, as configured (or the defaults). */
  lanes: readonly string[]
  setLanes: (lanes: readonly string[]) => void
}

function sameLanes(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((key, i) => key === b[i])
}

/**
 * The project's board lanes. Custom statuses come from `status.custom`
 * through the query the Statuses settings use, so saving there updates the
 * board; while it loads, or when bd can't read the config, only built-in
 * statuses can be lanes. The lane order is stored per project in
 * localStorage; unset means the default lanes.
 */
export function useBoardColumns(project: string): BoardColumnsState {
  const config = useQuery({
    queryKey: ['config', project, 'status.custom'],
    queryFn: () => getConfigFn({ data: { project, key: 'status.custom' } }),
    staleTime: 60_000,
    retry: false,
  })

  // Read after mount, like the sidebar state: the server render has no
  // localStorage, and reading it during render would break hydration.
  const [lanes, setLaneState] = useState<readonly string[]>(DEFAULT_LANES)
  useEffect(() => {
    setLaneState(getStoredLanes(project) ?? DEFAULT_LANES)
  }, [project])

  const setLanes = useCallback(
    (next: readonly string[]) => {
      const useDefault = next.length === 0 || sameLanes(next, DEFAULT_LANES)
      setStoredLanes(project, useDefault ? null : [...next])
      setLaneState(useDefault ? DEFAULT_LANES : next)
    },
    [project],
  )

  const statuses = useMemo(
    () => laneStatuses(parseCustomStatuses(config.data ?? '')),
    [config.data],
  )
  const columns = useMemo(
    () => boardColumns(statuses, lanes),
    [statuses, lanes],
  )
  return { columns, statuses, lanes, setLanes }
}
