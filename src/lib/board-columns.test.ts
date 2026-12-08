import { describe, expect, it } from 'vitest'

import {
  DEFAULT_LANES,
  boardColumnOf,
  boardColumns,
  groupByBoardColumn,
  laneStatuses,
} from './board-columns'

const custom = [
  { name: 'in_stack', category: 'wip' as const },
  { name: 'in_review', category: 'active' as const },
  { name: 'shipped', category: 'done' as const },
]

describe('laneStatuses', () => {
  it('lists built-in statuses first, then custom ones in status.custom order', () => {
    const statuses = laneStatuses(custom)
    expect(statuses.map((s) => s.name)).toEqual([
      'open',
      'in_progress',
      'blocked',
      'deferred',
      'closed',
      'pinned',
      'hooked',
      'in_stack',
      'in_review',
      'shipped',
    ])
    expect(statuses.find((s) => s.name === 'deferred')).toEqual({
      name: 'deferred',
      category: 'frozen',
      builtIn: true,
    })
    expect(statuses.find((s) => s.name === 'in_stack')).toEqual({
      name: 'in_stack',
      category: 'wip',
      builtIn: false,
    })
  })

  it('skips custom names that repeat or shadow a built-in status', () => {
    const statuses = laneStatuses([
      { name: 'in_stack', category: 'wip' },
      { name: 'in_stack', category: 'active' },
      { name: 'closed', category: 'active' },
    ])
    expect(statuses.filter((s) => s.name === 'in_stack')).toHaveLength(1)
    expect(statuses.find((s) => s.name === 'closed')?.builtIn).toBe(true)
  })
})

describe('boardColumns', () => {
  it('defaults to Open, In progress, Blocked, Closed', () => {
    expect(DEFAULT_LANES).toEqual(['open', 'in_progress', 'blocked', 'closed'])
    expect(boardColumns().map((c) => [c.key, c.label, c.tone])).toEqual([
      ['open', 'Open', 'open'],
      ['in_progress', 'In progress', 'in_progress'],
      ['blocked', 'Blocked', 'blocked'],
      ['closed', 'Closed', 'closed'],
    ])
  })

  it('follows the lane order, with tones by category for other statuses', () => {
    const columns = boardColumns(laneStatuses(custom), [
      'in_stack',
      'open',
      'deferred',
      'shipped',
      'hooked',
    ])
    expect(columns.map((c) => [c.key, c.label, c.tone])).toEqual([
      ['in_stack', 'In stack', 'in_progress'],
      ['open', 'Open', 'open'],
      ['deferred', 'Deferred', 'open'],
      ['shipped', 'Shipped', 'closed'],
      ['hooked', 'Hooked', 'in_progress'],
    ])
  })

  it('skips unknown statuses and repeats', () => {
    const columns = boardColumns(laneStatuses(), [
      'open',
      'in_stack',
      'open',
      'closed',
    ])
    expect(columns.map((c) => c.key)).toEqual(['open', 'closed'])
  })
})

describe('boardColumnOf', () => {
  const columns = boardColumns(laneStatuses(custom), [
    'open',
    'in_progress',
    'in_stack',
    'deferred',
    'closed',
  ])

  it('puts a bead in its own status lane', () => {
    expect(
      boardColumnOf({ status: 'in_stack', status_category: 'wip' }, columns),
    ).toBe('in_stack')
    // An optimistic move may not know the category yet.
    expect(boardColumnOf({ status: 'in_stack' }, columns)).toBe('in_stack')
    expect(boardColumnOf({ status: 'deferred' }, columns)).toBe('deferred')
  })

  it('falls back to the built-in column of a status without a lane', () => {
    expect(
      boardColumnOf(
        { status: 'in_review', status_category: 'active' },
        columns,
      ),
    ).toBe('open')
    expect(boardColumnOf({ status: 'hooked' }, columns)).toBe('in_progress')
    expect(boardColumnOf({ status: 'pinned' }, columns)).toBe('open')
    expect(boardColumnOf({ status: 'deferred' }, boardColumns())).toBe('open')
  })

  it('is null when neither the status nor its fallback has a lane', () => {
    expect(boardColumnOf({ status: 'blocked' }, columns)).toBeNull()
    const noClosed = boardColumns(laneStatuses(), ['open', 'in_progress'])
    expect(boardColumnOf({ status: 'closed' }, noClosed)).toBeNull()
    expect(
      boardColumnOf({ status: 'shipped', status_category: 'done' }, noClosed),
    ).toBeNull()
  })
})

describe('groupByBoardColumn', () => {
  it('gives every lane a list, sorts each, and leaves out beads with no lane', () => {
    const columns = boardColumns(laneStatuses(custom), [
      'in_progress',
      'in_stack',
      'open',
    ])
    const grouped = groupByBoardColumn(
      [
        { id: 'b', status: 'in_stack', status_category: 'wip' as const },
        { id: 'a', status: 'in_stack', status_category: 'wip' as const },
        { id: 'c', status: 'in_progress' },
        { id: 'd', status: 'closed' },
      ],
      columns,
      (x, y) => x.id.localeCompare(y.id),
    )
    expect(Object.keys(grouped)).toEqual(['in_progress', 'in_stack', 'open'])
    expect(grouped.in_stack.map((b) => b.id)).toEqual(['a', 'b'])
    expect(grouped.in_progress.map((b) => b.id)).toEqual(['c'])
    expect(grouped.open).toEqual([])
  })
})
