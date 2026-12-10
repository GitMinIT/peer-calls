import { AnyAction } from 'redux'
import * as constants from '../constants'
import { DebugLogActionType, LogEntry, log } from '../actions/DebugActions'
import { isRejectedAction } from '../async'

export type DebugLogState = LogEntry[]

const defaultState: DebugLogState = []

// Prevent the log from growing without bounds on long calls.
export const MAX_LOG_ENTRIES = 500

export default function debugLog (
  state = defaultState,
  action: AnyAction,
) {
  if (isRejectedAction(action)) {
    action = log('error', '' + action.payload)
  }
  return handleDebugLog(state, action)
}

function handleDebugLog (
  state = defaultState,
  action: DebugLogActionType,
) {
  switch (action.type) {
    case constants.DEBUG_LOG_ADD:
      return [...state, action.payload].slice(-MAX_LOG_ENTRIES)
    case constants.DEBUG_LOG_CLEAR:
      return defaultState
    default:
      return state
  }
}
