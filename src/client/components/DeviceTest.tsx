import classnames from 'classnames'
import React from 'react'
import { MdCheckCircle, MdMic, MdScreenShare, MdStop, MdVideocam, MdVolumeUp } from 'react-icons/md'
import { error as logErrorAction, info as logInfoAction } from '../actions/NotifyActions'
import { AudioMessage, audioProcessor } from '../audio'
import { LocalStream } from '../reducers/streams'
import { AudioContext } from '../window'
import VideoSrc from './VideoSrc'

export interface DeviceTestProps {
  stream?: LocalStream
  logError: typeof logErrorAction
  logInfo: typeof logInfoAction
}

export interface DeviceTestState {
  screenStream: MediaStream | null
  screenError: string | null
  testingScreen: boolean
  playing: boolean
  heard: boolean | null
  micLevel: number
}

// Above this (eased) volume the mic is considered to pick up sound well.
const MIC_OK_THRESHOLD = 0.15

interface DisplayMediaCapable {
  getDisplayMedia?: (constraints: {
    video: boolean
    audio: boolean
  }) => Promise<MediaStream>
}

function mediaDevices(): MediaDevices & DisplayMediaCapable {
  return navigator.mediaDevices as MediaDevices & DisplayMediaCapable
}

function canShareScreen(): boolean {
  const md = mediaDevices()
  return !!md && typeof md.getDisplayMedia === 'function'
}

export default class DeviceTest
extends React.PureComponent<DeviceTestProps, DeviceTestState> {
  state: DeviceTestState = {
    screenStream: null,
    screenError: null,
    testingScreen: false,
    playing: false,
    heard: null,
    micLevel: 0,
  }

  private unsubscribeAudio: () => void = () => {}

  componentDidMount() {
    this.resubscribe()
  }

  componentDidUpdate(prevProps: DeviceTestProps) {
    if (prevProps.stream !== this.props.stream) {
      this.resubscribe()
    }
  }

  componentWillUnmount() {
    this.unsubscribeAudio()
    this.stopScreenTracks()
  }

  resubscribe = () => {
    this.unsubscribeAudio()

    const streamId = this.props.stream && this.props.stream.streamId

    if (!streamId) {
      return
    }

    this.unsubscribeAudio = audioProcessor
    .subscribe(streamId, this.handleAudioMessage)
  }

  handleAudioMessage = (msg: AudioMessage) => {
    if (msg.type !== 'volume') {
      return
    }

    // ease out function, same as in VUMeter
    const scaled = 1 - Math.pow(1 - msg.volume, 3)

    this.setState({ micLevel: scaled })
  }

  getVideoTrack(): MediaStreamTrack | undefined {
    const stream = this.props.stream
    return stream ? stream.stream.getVideoTracks()[0] : undefined
  }

  getAudioTrack(): MediaStreamTrack | undefined {
    const stream = this.props.stream
    return stream ? stream.stream.getAudioTracks()[0] : undefined
  }

  videoStatus(): { ok: boolean, label: string } {
    const track = this.getVideoTrack()

    if (!track) {
      return { ok: false, label: 'No camera detected' }
    }

    if (track.readyState !== 'live') {
      return { ok: false, label: 'Camera is not ready' }
    }

    const settings = track.getSettings()

    return {
      ok: true,
      label: `Camera works (${settings.width}×${settings.height})`,
    }
  }

  micStatus(): { ok: boolean, label: string } {
    const track = this.getAudioTrack()

    if (!track) {
      return { ok: false, label: 'No microphone detected' }
    }

    if (track.readyState !== 'live') {
      return { ok: false, label: 'Microphone is not ready' }
    }

    return { ok: true, label: 'Microphone works — speak and watch the bar' }
  }

  // A soft two-note chime (G4 -> C5, triangle wave, gentle envelope) so the
  // speaker test is friendly and calm.
  playTestSound = () => {
    this.setState({ playing: true, heard: null })

    try {
      const ctx = new AudioContext()
      const t0 = ctx.currentTime + 0.05

      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0.0001, t0)
      gain.gain.exponentialRampToValueAtTime(0.12, t0 + 0.08)
      gain.gain.setValueAtTime(0.12, t0 + 0.45)
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.9)

      const osc = ctx.createOscillator()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(392, t0)
      osc.frequency.setValueAtTime(392, t0 + 0.4)
      osc.frequency.linearRampToValueAtTime(523.25, t0 + 0.55)

      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(t0)
      osc.stop(t0 + 0.95)

      setTimeout(() => {
        ctx.close()
        this.setState({ playing: false })
      }, 1200)
    } catch (err) {
      this.props.logError('Speaker test failed: {0}', err)
      this.setState({ playing: false })
    }
  }

  answerHeard = (heard: boolean) => {
    this.setState({ heard })
    const answer = heard ? 'sound heard' : 'no sound heard'
    this.props.logInfo('Speaker test: {0}', answer)
  }

  handleTestScreen = async () => {
    this.setState({ testingScreen: true, screenError: null })

    try {
      const md = mediaDevices()
      const stream = await md.getDisplayMedia!({
        video: true,
        audio: false,
      })
      this.setState({ screenStream: stream, testingScreen: false })
    } catch (err) {
      this.props.logError('Screen share test failed: {0}', err)
      this.setState({
        testingScreen: false,
        screenError:
          'Screen sharing did not start — check the browser permission prompt.',
      })
    }
  }

  stopScreenTracks = () => {
    const { screenStream } = this.state

    if (screenStream) {
      screenStream.getTracks().forEach(track => track.stop())
    }
  }

  handleStopScreen = () => {
    this.stopScreenTracks()
    this.setState({ screenStream: null })
  }

  render() {
    const video = this.videoStatus()
    const mic = this.micStatus()
    const micLevelOk = this.state.micLevel >= MIC_OK_THRESHOLD
    const {
      heard,
      playing,
      screenError,
      screenStream,
      testingScreen,
    } = this.state

    return (
      <div className='device-test'>
        <div className='device-test-row'>
          <MdVideocam className='device-test-icon' />
          <span
            className={classnames('device-test-status', {
              ok: video.ok,
              error: !video.ok,
            })}
          >
            {video.label}
          </span>
          {video.ok && <MdCheckCircle className='device-test-check' />}
        </div>

        <div className='device-test-row'>
          <MdMic className='device-test-icon' />
          <span
            className={classnames('device-test-status', {
              ok: mic.ok,
              error: !mic.ok,
            })}
          >
            {mic.label}
          </span>
          {mic.ok && <MdCheckCircle className='device-test-check' />}
        </div>

        {mic.ok && (
          <div className='device-test-meter'>
            <div
              className='device-test-meter-fill'
              style={{ width: Math.round(this.state.micLevel * 100) + '%' }}
            />
            {micLevelOk && <span className='device-test-ok'>level OK</span>}
          </div>
        )}

        <div className='device-test-row'>
          <MdVolumeUp className='device-test-icon' />
          <button
            className='device-test-button'
            disabled={playing}
            onClick={this.playTestSound}
            type='button'
          >
            {playing ? 'Playing…' : 'Play test sound'}
          </button>
          {heard !== null && (
            <span className='device-test-status ok'>
              {heard
                ? 'Great, your speakers work!'
                : 'No sound? Check your speaker volume.'}
            </span>
          )}
        </div>

        {!playing && heard === null && (
          <div className='device-test-row device-test-heard'>
            <span>Did you hear a soft chime?</span>
            <button
              className='device-test-button'
              onClick={() => this.answerHeard(true)}
              type='button'
            >
              Yes
            </button>
            <button
              className='device-test-button'
              onClick={() => this.answerHeard(false)}
              type='button'
            >
              No
            </button>
          </div>
        )}

        <div className='device-test-row'>
          <MdScreenShare className='device-test-icon' />
          {!canShareScreen() ? (
            <button className='device-test-button' disabled type='button'>
              Screen sharing not supported by this browser
            </button>
          ) : screenStream ? (
            <button
              className='device-test-button'
              onClick={this.handleStopScreen}
              type='button'
            >
              <MdStop /> Stop
            </button>
          ) : (
            <button
              className='device-test-button'
              disabled={testingScreen}
              onClick={this.handleTestScreen}
              type='button'
            >
              {testingScreen
                ? 'Waiting for permission…'
                : 'Test screen sharing'}
            </button>
          )}
        </div>

        {screenError && (
          <div className='device-test-error'>{screenError}</div>
        )}

        {screenStream && (
          <div className='device-test-screen'>
            <VideoSrc srcObject={screenStream} autoPlay muted />
            <span>Screen preview — this is what others would see</span>
          </div>
        )}
      </div>
    )
  }
}
