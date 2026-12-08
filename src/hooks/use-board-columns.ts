import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'

import { getStoredLanes, setStoredLanes } from '@/lib/board-lanes'
import { parseCustomStatuses } from '@/lib/custom-statuses'
import { getConfigFn } from '@/lib/server'
import { boardColumns } from '@/lib/types'

import type { CustomStatusRow } from '@/lib/custom-statuses'
import type { BoardColumn } from '@/lib/types'

export interface BoardColumnsState {
  /** Columns to render, in order. */
  columns: BoardColumn[]
  /** The project's custom statuses (`status.custom`), lane candidates. */
  customStatuses: CustomStatusRow[]
  /** Custom statuses shown as their own column. */
  lanes: string[]
  setLanes: (lanes: string[]) => void
}

/**
 * The project's board columns: the built-in ones plus one per custom status
 * picked as a lane. The custom statuses come from `status.custom` through the
 * query the Statuses settings use, so saving there updates the board. While
 * loading, or when bd can't read the config, the board shows the built-in
 * columns and custom statuses sit in the column of their category.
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
  const [lanes, setLaneState] = useState<string[]>([])
  useEffect(() => {
    setLaneState(getStoredLanes(project))
  }, [project])

  const setLanes = useCallback(
    (next: string[]) => {
      setStoredLanes(project, next)
      setLaneState(next)
    },
    [project],
  )

  const customStatuses = useMemo(
    () => parseCustomStatuses(config.data ?? ''),
    [config.data],
  )
  const columns = useMemo(
    () => boardColumns(customStatuses, lanes),
    [customStatuses, lanes],
  )
  return { columns, customStatuses, lanes, setLanes }
}
