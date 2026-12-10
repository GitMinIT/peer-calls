import { ME } from '../constants'
import { StreamsState } from '../reducers/streams'
import { WindowStates } from '../reducers/windowStates'
import { Nicknames } from '../reducers/nicknames'
import { State } from '../store'
import { getStreamsByState } from './getStreamsByState'

describe('getStreamsByState', () => {
  const nicknames: Nicknames = {
    [ME]: 'me',
    'peer-with-stream': 'alice',
    'peer-without-stream': 'bob',
  }

  const streams: StreamsState = {
    localStreams: {},
    pubStreamsKeysByPeerId: {
      'peer-with-stream': { 'stream-1': undefined },
    },
    pubStreams: {
      'stream-1': {
        streamId: 'stream-1',
        peerId: 'peer-with-stream',
        pubTracks: {},
      },
    },
    remoteStreamsKeysByClientId: {},
    remoteStreams: {
      'stream-1': {
        stream: {} as MediaStream,
        streamId: 'stream-1',
        url: 'blob:stream-1',
      },
    },
  }

  function makeState(windowStates: WindowStates): State {
    return {
      windowStates,
      nicknames,
      streams,
    } as State
  }

  it('lists all users in `all`, even without streams', () => {
    const { all } = getStreamsByState(makeState({}))
    expect(all.map(s => s.peerId).sort()).toEqual([
      ME,
      'peer-with-stream',
      'peer-without-stream',
    ])
  })

  it('only users with a stream occupy grid space', () => {
    const { maximized, minimized } = getStreamsByState(makeState({}))
    expect(maximized.map(s => s.peerId)).toEqual(['peer-with-stream'])
    expect(minimized).toEqual([])
  })

  it('minimized streams are not shown in the grid', () => {
    const { all, maximized, minimized } = getStreamsByState(makeState({
      'peer-with-stream_stream-1': 'minimized',
    }))
    expect(maximized).toEqual([])
    expect(minimized.map(s => s.peerId)).toEqual(['peer-with-stream'])
    expect(all.length).toBe(3)
  })

  it('returns empty grid lists when nobody is sharing', () => {
    const emptyStreams: StreamsState = {
      localStreams: {},
      pubStreamsKeysByPeerId: {},
      pubStreams: {},
      remoteStreamsKeysByClientId: {},
      remoteStreams: {},
    }
    const state = { ...makeState({}), streams: emptyStreams } as State
    const { all, maximized, minimized } = getStreamsByState(state)
    expect(all.map(s => s.peerId).sort()).toEqual([
      ME,
      'peer-with-stream',
      'peer-without-stream',
    ])
    expect(maximized).toEqual([])
    expect(minimized).toEqual([])
  })
})
