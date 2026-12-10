import * as constants from '../constants'
import { MessageAddAction, MessageSendAction } from '../actions/ChatActions'
import { DebugLogAddAction } from '../actions/DebugActions'
import { NotificationAddAction } from '../actions/NotifyActions'

export interface Message {
  peerId: string
  message: string
  timestamp: string
  data?: string
  image?: boolean
  // Indicates whether or not the message should be counted
  system?: boolean
}

export interface MessagesState {
  list: Message[]
  count: number
}

const defaultState: MessagesState = {
  list: [],
  count: 0,
}

function convertToSystemMessage(
  action: NotificationAddAction | DebugLogAddAction,
): Message {
  return {
    peerId: '[PeerCalls]',
    message: action.payload.message,
    system: true,
    timestamp: new Date().toLocaleString(),
  }
}

const imageRegexp = /^data:image\/(png|jpg|jpeg|gif);base64/

function handleMessage(
  state: MessagesState,
  action: MessageAddAction,
): MessagesState {
  const { payload } = action

  const count = state.count + 1

  switch (payload.type) {
    case 'file':
      return {
        ...state,
        count,
        list: [...state.list, {
          data: payload.payload.data,
          image: imageRegexp.test(payload.payload.data),
          peerId: payload.peerId,
          message: payload.payload.name,
          timestamp: new Date(payload.timestamp).toLocaleString(),
        }],
      }
    case 'text':
      return {
        ...state,
        count,
        list: [...state.list, {
          peerId: payload.peerId,
          message: payload.payload,
          timestamp: new Date(payload.timestamp).toLocaleString(),
        }],
      }
    default:
      return state
  }
}

export type MessagesAction =
  MessageAddAction |
  MessageSendAction |
  NotificationAddAction |
  DebugLogAddAction

export default function messages (
  state = defaultState,
    action: MessagesAction,
): MessagesState {
  switch (action.type) {
    case constants.NOTIFY:
    case constants.DEBUG_LOG_ADD:
      return {
        ...state,
        list: [...state.list, convertToSystemMessage(action)],
      }
    case constants.MESSAGE_ADD:
      return handleMessage(state, action)
    default:
      return state
  }
}
