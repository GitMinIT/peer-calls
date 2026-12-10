jest.mock('../window')

import React from 'react'
import ReactDOM from 'react-dom'
import TestUtils from 'react-dom/test-utils'
import { info, error } from '../actions/NotifyActions'
import { MediaStream, MediaStreamTrack } from '../window'
import DeviceTest from './DeviceTest'

describe('DeviceTest', () => {
  let div: HTMLDivElement
  let logError: jest.Mock
  let logInfo: jest.Mock

  function makeStream(withVideo: boolean, withAudio: boolean) {
    const stream = new MediaStream()

    if (withVideo) {
      const track = new MediaStreamTrack()
      ;(track as any).readyState = 'live'
      track.getSettings = () => ({ width: 640, height: 480 })
      stream.addTrack(track as any)
    }

    if (withAudio) {
      const track = new MediaStreamTrack()
      ;(track as any).kind = 'audio'
      ;(track as any).readyState = 'live'
      stream.addTrack(track as any)
    }

    return {
      stream: stream as any,
      streamId: stream.id,
      type: 'camera',
      mirror: true,
    }
  }

  function render(stream?: any) {
    logError = jest.fn((...args: any[]) => error(...args))
    logInfo = jest.fn((...args: any[]) => info(...args))
    div = document.createElement('div')
    ReactDOM.render(
      <DeviceTest stream={stream} logError={logError} logInfo={logInfo} />,
      div,
    )
    return div
  }

  afterEach(() => {
    ReactDOM.unmountComponentAtNode(div)
  })

  it('shows that no camera/mic are detected without a stream', () => {
    render(undefined)
    const statuses = Array.from(
      div.querySelectorAll('.device-test-status'),
    ).map(el => el.textContent)
    expect(statuses).toContain('No camera detected')
    expect(statuses).toContain('No microphone detected')
    expect(div.querySelector('.device-test-meter')).toBeNull()
  })

  it('shows camera resolution and mic hint when devices work', () => {
    render(makeStream(true, true))
    const statuses = Array.from(
      div.querySelectorAll('.device-test-status'),
    ).map(el => el.textContent)
    expect(statuses).toContain('Camera works (640×480)')
    expect(statuses.some(s => s!.includes('Microphone works'))).toBe(true)
    expect(div.querySelector('.device-test-meter')).toBeTruthy()
    expect(div.querySelectorAll('.device-test-check').length).toBe(2)
  })

  it('plays a test sound and records the answer', () => {
    jest.useFakeTimers()
    render(makeStream(true, true))
    const play = Array.from(div.querySelectorAll('button'))
    .find(b => b.textContent === 'Play test sound')!
    TestUtils.Simulate.click(play)
    expect(div.textContent).toContain('Playing…')
    jest.runAllTimers()
    expect(div.textContent).toContain('Did you hear a soft chime?')
    const yes = Array.from(div.querySelectorAll('button'))
    .find(b => b.textContent === 'Yes')!
    TestUtils.Simulate.click(yes)
    expect(div.textContent).toContain('Great, your speakers work!')
    expect(logInfo.mock.calls.length).toBe(1)
    jest.useRealTimers()
  })

  function findButton(label: string): HTMLButtonElement {
    return Array.from(div.querySelectorAll('button'))
    .find(b => b.textContent === label)! as HTMLButtonElement
  }

  it('tests screen sharing and stops it again', async () => {
    const track = new MediaStreamTrack()
    const screenStream = new MediaStream()
    screenStream.addTrack(track as any)
    const getDisplayMedia = jest.fn().mockResolvedValue(screenStream)
    ;(navigator.mediaDevices as any).getDisplayMedia = getDisplayMedia

    render(makeStream(true, true))
    const testButton = findButton('Test screen sharing')
    await TestUtils.act(async () => {
      TestUtils.Simulate.click(testButton)
      await Promise.resolve()
    })

    expect(getDisplayMedia.mock.calls)
    .toEqual([[{ video: true, audio: false }]])
    expect(div.querySelector('.device-test-screen video')).toBeTruthy()
    expect(div.textContent).toContain('Screen preview')

    const stop = Array.from(div.querySelectorAll('button'))
    .find(b => b.textContent!.includes('Stop'))!
    TestUtils.Simulate.click(stop)
    expect(track.stop).toHaveBeenCalled()
    expect(div.querySelector('.device-test-screen')).toBeNull()
  })

  it('shows a disabled note when screen sharing is unsupported', () => {
    const md = navigator.mediaDevices as any
    const original = md.getDisplayMedia
    delete md.getDisplayMedia

    render(makeStream(true, true))
    const button = Array.from(div.querySelectorAll('button'))
    .find(b => b.textContent!.includes('not supported'))!
    expect(button).toBeTruthy()
    expect((button as HTMLButtonElement).disabled).toBe(true)

    md.getDisplayMedia = original
  })

  it('shows inline error and logs when screen sharing is denied', async () => {
    const err = new Error('denied')
    const getDisplayMedia = jest.fn().mockRejectedValue(err)
    ;(navigator.mediaDevices as any).getDisplayMedia = getDisplayMedia

    render(makeStream(true, true))
    await TestUtils.act(async () => {
      TestUtils.Simulate.click(findButton('Test screen sharing'))
      await Promise.resolve()
    })

    expect(div.querySelector('.device-test-error')).toBeTruthy()
    expect(div.textContent).toContain('Screen sharing did not start')
    expect(logError.mock.calls.length).toBe(1)
  })
})
