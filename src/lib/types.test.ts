import { describe, expect, it } from 'vitest'

import {
  boardColumnOf,
  boardColumns,
  groupBeadLinks,
  groupByBoardColumn,
  isEpic,
  mapStatus,
} from './types'

describe('mapStatus', () => {
  it('maps known bd statuses to board columns', () => {
    expect(mapStatus({ status: 'open' })).toEqual({ column: 'open' })
    expect(mapStatus({ status: 'in_progress' })).toEqual({
      column: 'in_progress',
    })
    expect(mapStatus({ status: 'blocked' })).toEqual({ column: 'blocked' })
    expect(mapStatus({ status: 'closed' })).toEqual({ column: 'closed' })
  })

  it('keeps special bd statuses visible as badges', () => {
    expect(mapStatus({ status: 'deferred' })).toEqual({
      column: 'open',
      badge: { label: 'Deferred', tone: 'muted' },
    })
    expect(mapStatus({ status: 'hooked' })).toEqual({
      column: 'in_progress',
      badge: { label: 'Hooked', tone: 'info' },
    })
    expect(mapStatus({ status: 'pinned' })).toEqual({
      column: 'open',
      badge: { label: 'Pinned', tone: 'warning' },
    })
  })

  it('places custom statuses by their bd category and names them', () => {
    expect(mapStatus({ status: 'in_review', status_category: 'wip' })).toEqual({
      column: 'in_progress',
      badge: { label: 'In review', tone: 'info' },
    })
    expect(mapStatus({ status: 'archived', status_category: 'done' })).toEqual({
      column: 'closed',
      badge: { label: 'Archived', tone: 'info' },
    })
    expect(mapStatus({ status: 'icebox', status_category: 'frozen' })).toEqual({
      column: 'open',
      badge: { label: 'Icebox', tone: 'muted' },
    })
  })

  it('still names a custom status whose category is unknown', () => {
    expect(mapStatus({ status: 'triaged' })).toEqual({
      column: 'open',
      badge: { label: 'Triaged', tone: 'muted' },
    })
  })
})

describe('isEpic', () => {
  it('detects epic issue types', () => {
    expect(isEpic({ issue_type: 'epic' })).toBe(true)
    expect(isEpic({ issue_type: 'task' })).toBe(false)
  })
})

describe('groupBeadLinks', () => {
  it('splits blocks edges by direction and keeps the rest as related', () => {
    expect(
      groupBeadLinks([
        { id: 'ravo-nyu', type: 'blocks', direction: 'outgoing' },
        { id: 'ravo-cbf', type: 'blocks', direction: 'incoming' },
        { id: 'ravo-c4d', type: 'discovered-from', direction: 'outgoing' },
      ]),
    ).toEqual({
      blockedBy: ['ravo-nyu'],
      blocking: ['ravo-cbf'],
      related: [
        { id: 'ravo-c4d', type: 'discovered-from', direction: 'outgoing' },
      ],
    })
  })

  it('leaves parent-child edges out, since parent and children already carry them', () => {
    expect(
      groupBeadLinks([
        { id: 'ravo-epic', type: 'parent-child', direction: 'outgoing' },
      ]),
    ).toEqual({ blockedBy: [], blocking: [], related: [] })
  })

  describe('groupBeadLinks relates-to', () => {
    it('keeps relates-to links in the related group', () => {
      expect(
        groupBeadLinks([
          { id: 'ravo-x', type: 'relates-to', direction: 'outgoing' },
        ]),
      ).toEqual({
        blockedBy: [],
        blocking: [],
        related: [{ id: 'ravo-x', type: 'relates-to', direction: 'outgoing' }],
      })
    })
  })

  it('handles a bead with no links', () => {
    expect(groupBeadLinks()).toEqual({
      blockedBy: [],
      blocking: [],
      related: [],
    })
  })
})

describe('boardColumns', () => {
  const custom = [
    { name: 'in_stack', category: 'wip' as const },
    { name: 'in_review', category: 'active' as const },
    { name: 'shipped', category: 'done' as const },
  ]

  it('is the built-in columns when no custom status is shown as a lane', () => {
    expect(boardColumns().map((c) => c.key)).toEqual([
      'open',
      'in_progress',
      'blocked',
      'closed',
    ])
    expect(boardColumns(custom).map((c) => c.key)).toEqual([
      'open',
      'in_progress',
      'blocked',
      'closed',
    ])
  })

  it('places shown custom statuses after In progress, in status.custom order', () => {
    const columns = boardColumns(custom, ['shipped', 'in_stack'])
    expect(columns.map((c) => c.key)).toEqual([
      'open',
      'in_progress',
      'in_stack',
      'shipped',
      'blocked',
      'closed',
    ])
    expect(columns[2]).toEqual({
      key: 'in_stack',
      label: 'In stack',
      tone: 'in_progress',
      category: 'wip',
    })
    expect(columns[3].tone).toBe('closed')
  })

  it('ignores picks that are not custom statuses, built-in names and repeats', () => {
    const columns = boardColumns(
      [
        { name: 'in_stack', category: 'wip' },
        { name: 'in_stack', category: 'active' },
        { name: 'deferred', category: 'frozen' },
      ],
      ['in_stack', 'deferred', 'gone'],
    )
    expect(columns.map((c) => c.key)).toEqual([
      'open',
      'in_progress',
      'in_stack',
      'blocked',
      'closed',
    ])
    expect(columns[2].category).toBe('wip')
  })
})

describe('boardColumnOf', () => {
  const columns = boardColumns(
    [{ name: 'in_stack', category: 'wip' }],
    ['in_stack'],
  )

  it('puts a custom status with a lane into its own column', () => {
    expect(
      boardColumnOf({ status: 'in_stack', status_category: 'wip' }, columns),
    ).toBe('in_stack')
    // An optimistic move may not know the category yet.
    expect(boardColumnOf({ status: 'in_stack' }, columns)).toBe('in_stack')
  })

  it('falls back to the category column for a custom status without a lane', () => {
    expect(
      boardColumnOf(
        { status: 'in_stack', status_category: 'wip' },
        boardColumns(),
      ),
    ).toBe('in_progress')
    expect(
      boardColumnOf(
        { status: 'in_review', status_category: 'active' },
        columns,
      ),
    ).toBe('open')
  })

  it('keeps built-in statuses in their usual columns', () => {
    expect(boardColumnOf({ status: 'blocked' }, columns)).toBe('blocked')
    expect(boardColumnOf({ status: 'hooked' }, columns)).toBe('in_progress')
    expect(boardColumnOf({ status: 'deferred' }, columns)).toBe('open')
  })
})

describe('groupByBoardColumn', () => {
  it('gives every column a list and sorts each one', () => {
    const columns = boardColumns(
      [{ name: 'in_stack', category: 'wip' }],
      ['in_stack'],
    )
    const grouped = groupByBoardColumn(
      [
        { id: 'b', status: 'in_stack', status_category: 'wip' as const },
        { id: 'a', status: 'in_stack', status_category: 'wip' as const },
        { id: 'c', status: 'in_progress' },
      ],
      columns,
      (x, y) => x.id.localeCompare(y.id),
    )
    expect(Object.keys(grouped)).toEqual(columns.map((c) => c.key))
    expect(grouped.in_stack.map((b) => b.id)).toEqual(['a', 'b'])
    expect(grouped.in_progress.map((b) => b.id)).toEqual(['c'])
    expect(grouped.open).toEqual([])
  })
})
