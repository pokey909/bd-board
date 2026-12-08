import { describe, expect, it } from 'vitest'

import { parseStoredLanes } from './board-lanes'

describe('parseStoredLanes', () => {
  it('reads a stored lane order, without repeats', () => {
    expect(parseStoredLanes('["open","in_stack","closed","in_stack"]')).toEqual(
      ['open', 'in_stack', 'closed'],
    )
  })

  it('reads nothing, empty, malformed JSON and other shapes as not configured', () => {
    expect(parseStoredLanes(null)).toBeNull()
    expect(parseStoredLanes('')).toBeNull()
    expect(parseStoredLanes('[]')).toBeNull()
    expect(parseStoredLanes('{not json')).toBeNull()
    expect(parseStoredLanes('{"open":true}')).toBeNull()
    expect(parseStoredLanes('[1,"in_stack",null]')).toEqual(['in_stack'])
  })
})
