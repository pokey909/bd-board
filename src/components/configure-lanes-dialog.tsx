import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Columns3, GripVertical, Minus, Plus } from 'lucide-react'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { DEFAULT_LANES, laneColumn } from '@/lib/board-columns'
import { cn } from '@/lib/utils'

import type { DragEndEvent } from '@dnd-kit/core'
import type { BeadColumn } from '@/lib/types'
import type { LaneStatus } from '@/lib/board-columns'

interface ConfigureLanesButtonProps {
  project: string
  /** Every status that can be a lane, built-in first. */
  statuses: LaneStatus[]
  /** Lane keys in order. */
  lanes: readonly string[]
  onSave: (lanes: string[]) => void
}

const DOT_CLASS: Record<BeadColumn, string> = {
  open: 'bg-status-open',
  in_progress: 'bg-status-progress',
  blocked: 'bg-status-blocked',
  closed: 'bg-status-closed',
}

const ROW_CLASS =
  'grid grid-cols-[auto_1fr_auto_auto] items-center gap-2 border-b border-border px-2 py-1.5 last:border-b-0'

function StatusCells({ status }: { status: LaneStatus }) {
  const column = laneColumn(status)
  return (
    <>
      <span className="flex min-w-0 items-center gap-2">
        <span
          aria-hidden="true"
          className={cn('size-2 shrink-0 rounded-full', DOT_CLASS[column.tone])}
        />
        <span className="truncate text-body text-foreground">
          {column.label}
        </span>
        <span className="truncate font-mono text-xs text-muted-foreground">
          {status.name}
        </span>
      </span>
      <span className="text-xs text-faint">
        {status.builtIn ? 'built-in' : status.category}
      </span>
    </>
  )
}

function ShownLaneRow({
  status,
  onRemove,
  canRemove,
}: {
  status: LaneStatus
  onRemove: () => void
  canRemove: boolean
}) {
  const label = laneColumn(status).label
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: status.name })

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
      }}
      className={cn(
        ROW_CLASS,
        isDragging &&
          'relative z-10 rounded-md bg-popover ring-1 ring-primary/40',
      )}
      data-lane={status.name}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Reorder ${label}`}
        className="cursor-grab touch-none text-muted-foreground hover:text-foreground active:cursor-grabbing"
      >
        <GripVertical aria-hidden="true" />
      </Button>
      <StatusCells status={status} />
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label={`Remove ${label} lane`}
        onClick={onRemove}
        disabled={!canRemove}
      >
        <Minus aria-hidden="true" />
      </Button>
    </li>
  )
}

/**
 * Header button and dialog that pick the board's lanes: which statuses get a
 * column, and in which order. Beads whose status has no lane sit in the lane
 * of their built-in column (custom statuses by category); when that lane is
 * hidden too, the board leaves them out.
 */
export function ConfigureLanesButton({
  project,
  statuses,
  lanes,
  onSave,
}: ConfigureLanesButtonProps) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<string[]>([])
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  const byName = useMemo(
    () => new Map(statuses.map((s) => [s.name, s])),
    [statuses],
  )
  const shown = draft
    .map((name) => byName.get(name))
    .filter((s): s is LaneStatus => s !== undefined)
  const available = statuses.filter((s) => !draft.includes(s.name))
  const customised =
    lanes.length !== DEFAULT_LANES.length ||
    lanes.some((key, i) => key !== DEFAULT_LANES[i])

  function openDialog() {
    // Unknown lanes stay in the draft, hidden: a custom status whose config
    // has not loaded yet must survive a save.
    setDraft([...new Set(lanes)])
    setOpen(true)
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    setDraft((prev) => {
      const from = prev.indexOf(String(active.id))
      const to = prev.indexOf(String(over.id))
      return from === -1 || to === -1 ? prev : arrayMove(prev, from, to)
    })
  }

  function save() {
    onSave(draft)
    setOpen(false)
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="h-8 gap-1.5"
        onClick={openDialog}
        aria-label={
          customised
            ? `Configure lanes (${lanes.length} lanes)`
            : 'Configure lanes'
        }
      >
        <Columns3 className="size-3.5" aria-hidden="true" />
        Lanes
        {customised ? (
          <span className="rounded bg-primary/15 px-1 text-[0.65rem] font-semibold tabular-nums text-primary-text">
            {lanes.length}
          </span>
        ) : null}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Configure lanes</DialogTitle>
            <DialogDescription>
              Add statuses to the board with +, and drag the handles to order
              the lanes. A status without a lane shows in the lane of its
              category; if that lane is hidden too, its beads are not shown.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <section className="flex min-w-0 flex-col gap-2">
              <h3 className="text-badge font-medium text-faint">
                Available statuses
              </h3>
              <ul
                aria-label="Available statuses"
                className="flex flex-col rounded-lg border border-border"
              >
                {available.length === 0 ? (
                  <li className="px-3 py-2 text-xs text-muted-foreground">
                    Every status has a lane.
                  </li>
                ) : (
                  available.map((status) => (
                    <li
                      key={status.name}
                      className={ROW_CLASS}
                      data-status={status.name}
                    >
                      <span className="size-[18px]" aria-hidden="true" />
                      <StatusCells status={status} />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Add ${laneColumn(status).label} lane`}
                        onClick={() => setDraft([...draft, status.name])}
                      >
                        <Plus aria-hidden="true" />
                      </Button>
                    </li>
                  ))
                )}
              </ul>
              {statuses.every((s) => s.builtIn) ? (
                <p className="text-xs text-muted-foreground">
                  Custom statuses are added under{' '}
                  <Link
                    to="/p/$project/settings"
                    params={{ project }}
                    search={{ section: 'statuses' }}
                    className="text-primary-text underline-offset-2 hover:underline"
                    onClick={() => setOpen(false)}
                  >
                    Settings → Statuses
                  </Link>
                  .
                </p>
              ) : null}
            </section>

            <section className="flex min-w-0 flex-col gap-2">
              <h3 className="text-badge font-medium text-faint">
                Shown lanes, left to right
              </h3>
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={onDragEnd}
              >
                <SortableContext
                  items={shown.map((s) => s.name)}
                  strategy={verticalListSortingStrategy}
                >
                  <ul
                    aria-label="Shown lanes"
                    className="flex flex-col rounded-lg border border-border"
                  >
                    {shown.map((status) => (
                      <ShownLaneRow
                        key={status.name}
                        status={status}
                        canRemove={shown.length > 1}
                        onRemove={() =>
                          setDraft(draft.filter((n) => n !== status.name))
                        }
                      />
                    ))}
                  </ul>
                </SortableContext>
              </DndContext>
            </section>
          </div>

          <DialogFooter className="sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setDraft([...DEFAULT_LANES])}
            >
              Reset to default
            </Button>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={save}
                disabled={shown.length === 0}
              >
                Save
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
