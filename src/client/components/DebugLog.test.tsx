import React from 'react'
import ReactDOM from 'react-dom'
import TestUtils from 'react-dom/test-utils'
import { clear, logError, logWarning } from '../actions/DebugActions'
import DebugLog from './DebugLog'

describe('DebugLog', () => {
  let onClear: jest.Mock
  let div: HTMLDivElement

  function render (entries = [
    logWarning('careful').payload,
    logError('boom').payload,
  ]) {
    onClear = jest.fn(() => clear())
    div = document.createElement('div')
    ReactDOM.render(<DebugLog entries={entries} onClear={onClear} />, div)
    return div
  }

  afterEach(() => {
    ReactDOM.unmountComponentAtNode(div)
  })

  it('renders entries with type class and message', () => {
    render()
    const entries = div.querySelectorAll('.debug-entry')
    expect(entries.length).toBe(2)
    expect(entries[0].classList.contains('warning')).toBe(true)
    expect(entries[0].textContent).toContain('careful')
    expect(entries[1].classList.contains('error')).toBe(true)
    expect(entries[1].textContent).toContain('boom')
    expect(div.querySelector('.debug-entry-time')).toBeTruthy()
  })

  it('renders an empty state when there are no entries', () => {
    render([])
    expect(div.querySelector('.debug-log-empty')).toBeTruthy()
    expect(div.querySelectorAll('.debug-entry').length).toBe(0)
  })

  it('calls onClear when the clear button is clicked', () => {
    render()
    const button = div.querySelector('.debug-log-clear')!
    expect(onClear.mock.calls.length).toBe(0)
    TestUtils.Simulate.click(button)
    expect(onClear.mock.calls.length).toBe(1)
  })
})
