import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Columns3 } from 'lucide-react'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { statusLabel } from '@/lib/types'

import type { CustomStatusRow } from '@/lib/custom-statuses'

interface ConfigureLanesButtonProps {
  project: string
  /** The project's custom statuses, in `status.custom` order. */
  customStatuses: CustomStatusRow[]
  /** Custom statuses currently shown as their own column. */
  lanes: string[]
  onSave: (lanes: string[]) => void
}

/**
 * Header button and dialog that pick which custom statuses get their own
 * board column. Unpicked custom statuses stay in the column of their
 * category, labelled on the card.
 */
export function ConfigureLanesButton({
  project,
  customStatuses,
  lanes,
  onSave,
}: ConfigureLanesButtonProps) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<string[]>([])
  const shown = lanes.filter((name) =>
    customStatuses.some((s) => s.name === name),
  )

  function openDialog() {
    setDraft(shown)
    setOpen(true)
  }

  function toggle(name: string, checked: boolean) {
    setDraft((prev) =>
      checked ? [...prev, name] : prev.filter((n) => n !== name),
    )
  }

  function save() {
    // Keep `status.custom` order, which is also the column order.
    onSave(
      customStatuses.map((s) => s.name).filter((name) => draft.includes(name)),
    )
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
          shown.length > 0
            ? `Configure lanes (${shown.length} status lanes)`
            : 'Configure lanes'
        }
      >
        <Columns3 className="size-3.5" aria-hidden="true" />
        Lanes
        {shown.length > 0 ? (
          <span className="rounded bg-primary/15 px-1 text-[0.65rem] font-semibold tabular-nums text-primary-text">
            {shown.length}
          </span>
        ) : null}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Configure lanes</DialogTitle>
            <DialogDescription>
              Pick the custom statuses that get their own column, after In
              progress. The others stay in the column of their category.
            </DialogDescription>
          </DialogHeader>

          {customStatuses.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              This project has no custom statuses. Add them under{' '}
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
          ) : (
            <ul className="flex flex-col gap-1" aria-label="Status lanes">
              {customStatuses.map((status) => (
                <li key={status.name}>
                  <label className="flex items-center gap-2 rounded-md px-1 py-1 text-sm hover:bg-muted/50">
                    <input
                      type="checkbox"
                      checked={draft.includes(status.name)}
                      onChange={(event) =>
                        toggle(status.name, event.target.checked)
                      }
                    />
                    <span className="text-foreground">
                      {statusLabel(status.name)}
                    </span>
                    <span className="ml-auto font-mono text-xs text-muted-foreground">
                      {status.name}:{status.category}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}

          <DialogFooter>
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
              disabled={customStatuses.length === 0}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
