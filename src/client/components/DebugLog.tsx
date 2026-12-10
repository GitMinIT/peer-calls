import classnames from 'classnames'
import React from 'react'
import { MdDelete } from 'react-icons/md'
import { clear as clearDebugLog, LogEntry } from '../actions/DebugActions'

export interface DebugLogProps {
  entries: LogEntry[]
  onClear: typeof clearDebugLog
}

export default class DebugLog extends React.PureComponent<DebugLogProps> {
  listRef = React.createRef<HTMLDivElement>()

  componentDidMount () {
    this.scrollToBottom()
  }

  componentDidUpdate () {
    this.scrollToBottom()
  }

  scrollToBottom = () => {
    const el = this.listRef.current
    if (el) {
      el.scrollTop = el.scrollHeight
    }
  }

  render () {
    const { entries, onClear } = this.props

    return (
      <div className='debug-log'>
        <div className='debug-log-header'>
          <span className='debug-log-title'>Debug Log</span>
          <button
            className='debug-log-clear'
            onClick={onClear}
            title='Clear debug log'
            type='button'
          >
            <MdDelete />
            <span>Clear</span>
          </button>
        </div>
        <div className='debug-log-entries' ref={this.listRef}>
          {entries.length === 0 && (
            <div className='debug-log-empty'>
              No warnings or errors so far.
            </div>
          )}
          {entries.map(entry => (
            <div
              key={entry.id}
              className={classnames('debug-entry', entry.type)}
            >
              <span className='debug-entry-time'>
                {new Date(entry.timestamp).toLocaleTimeString()}
              </span>
              <span className='debug-entry-message'>{entry.message}</span>
            </div>
          ))}
        </div>
      </div>
    )
  }
}
