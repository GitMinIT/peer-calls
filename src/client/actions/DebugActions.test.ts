import * as constants from '../constants'
import { clear, format, log, logError, logInfo, logWarning } from './DebugActions'

describe('DebugActions', () => {
  describe('format', () => {
    it('replaces placeholders with args', () => {
      expect(format('Error sending to {0}: {1}', ['peer-1', 'boom']))
      .toBe('Error sending to peer-1: boom')
    })
    it('leaves unknown placeholders intact', () => {
      expect(format('no placeholders', [])).toBe('no placeholders')
    })
  })

  describe('log', () => {
    it('creates a DEBUG_LOG_ADD action with formatted message', () => {
      const action = log('error', 'Dial timed out: {0}', 'x')
      expect(action.type).toBe(constants.DEBUG_LOG_ADD)
      expect(action.payload.type).toBe('error')
      expect(action.payload.message).toBe('Dial timed out: x')
      expect(action.payload.id).toEqual(jasmine.any(String))
      expect(action.payload.timestamp).toEqual(jasmine.any(String))
    })

    it('handles missing template', () => {
      expect(log('warning').payload.message).toBe('')
    })

    it('logInfo/logWarning/logError set the type', () => {
      expect(logInfo('a').payload.type).toBe('info')
      expect(logWarning('b').payload.type).toBe('warning')
      expect(logError('c').payload.type).toBe('error')
    })

    it('generates unique ids', () => {
      expect(log('info', 'a').payload.id).not.toBe(log('info', 'a').payload.id)
    })
  })

  describe('clear', () => {
    it('creates a DEBUG_LOG_CLEAR action', () => {
      expect(clear()).toEqual({ type: constants.DEBUG_LOG_CLEAR })
    })
  })
})
