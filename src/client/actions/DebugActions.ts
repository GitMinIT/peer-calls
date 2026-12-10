import uniqueId from 'lodash/uniqueId'
import * as constants from '../constants'

export type LogType = 'info' | 'warning' | 'error'

export interface LogEntry {
  id: string
  type: LogType
  message: string
  timestamp: string
}

export interface DebugLogAddAction {
  type: 'DEBUG_LOG_ADD'
  payload: LogEntry
}

export interface DebugLogClearAction {
  type: 'DEBUG_LOG_CLEAR'
}

export type DebugLogActionType =
  DebugLogAddAction |
  DebugLogClearAction

export function format (template: string, args: string[]): string {
  return args
  .reduce((string, arg, i) => string.replace('{' + i + '}', arg), template)
}

export function log (type: LogType, ...args: any[]): DebugLogAddAction {
  const template = String(args[0] || '')
  return {
    type: constants.DEBUG_LOG_ADD,
    payload: {
      id: uniqueId('log'),
      type,
      message: format(template, Array.prototype.slice.call(args, 1)),
      timestamp: new Date().toISOString(),
    },
  }
}

export const logInfo = (...args: any[]): DebugLogAddAction =>
  log('info', ...args)

export const logWarning = (...args: any[]): DebugLogAddAction =>
  log('warning', ...args)

export const logError = (...args: any[]): DebugLogAddAction =>
  log('error', ...args)

export const clear = (): DebugLogClearAction => ({
  type: constants.DEBUG_LOG_CLEAR,
})
