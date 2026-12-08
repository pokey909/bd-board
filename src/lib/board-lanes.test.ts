import { describe, expect, it } from 'vitest'

import { parseStoredLanes } from './board-lanes'

describe('parseStoredLanes', () => {
  it('reads a stored list of status names, without repeats', () => {
    expect(parseStoredLanes('["in_stack","in_review","in_stack"]')).toEqual([
      'in_stack',
      'in_review',
    ])
  })

  it('reads nothing, malformed JSON and other shapes as no lanes', () => {
    expect(parseStoredLanes(null)).toEqual([])
    expect(parseStoredLanes('')).toEqual([])
    expect(parseStoredLanes('{not json')).toEqual([])
    expect(parseStoredLanes('{"in_stack":true}')).toEqual([])
    expect(parseStoredLanes('[1,"in_stack",null]')).toEqual(['in_stack'])
  })
})
