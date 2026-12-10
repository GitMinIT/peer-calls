import * as constants from '../constants'
import { clear, log } from '../actions/DebugActions'
import debugLog, { MAX_LOG_ENTRIES } from './debugLog'

describe('reducers/debugLog', () => {
  it('returns the default state', () => {
    expect(debugLog(undefined, { type: 'UNKNOWN' })).toEqual([])
  })

  it('appends entries on DEBUG_LOG_ADD', () => {
    let state = debugLog(undefined, log('warning', 'first'))
    state = debugLog(state, log('error', 'second: {0}', 42))
    expect(state.length).toBe(2)
    expect(state[0].type).toBe('warning')
    expect(state[0].message).toBe('first')
    expect(state[1].type).toBe('error')
    expect(state[1].message).toBe('second: 42')
    expect(state[1].timestamp).toEqual(jasmine.any(String))
  })

  it('clears the log on DEBUG_LOG_CLEAR', () => {
    let state = debugLog(undefined, log('error', 'boom'))
    state = debugLog(state, clear())
    expect(state).toEqual([])
  })

  it('converts rejected async actions to error entries', () => {
    const state = debugLog(undefined, {
      type: 'DIAL',
      status: 'rejected',
      payload: new Error('Dial timed out!'),
    })
    expect(state.length).toBe(1)
    expect(state[0].type).toBe('error')
    expect(state[0].message).toBe('Error: Dial timed out!')
  })

  it('caps the log at MAX_LOG_ENTRIES', () => {
    let state = debugLog(undefined, log('info', 'seed'))
    for (let i = 0; i < MAX_LOG_ENTRIES + 10; i++) {
      state = debugLog(state, log('info', 'entry ' + i))
    }
    expect(state.length).toBe(MAX_LOG_ENTRIES)
    expect(state[0].message).toBe('entry 10')
    const last = 'entry ' + (MAX_LOG_ENTRIES + 9)
    expect(state[state.length - 1].message).toBe(last)
  })

  it('ignores other actions', () => {
    const state = debugLog(undefined, log('error', 'boom'))
    expect(debugLog(state, { type: constants.NOTIFY })).toBe(state)
  })
})
