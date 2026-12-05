import React, { useCallback, useEffect, useRef, useState } from 'react'

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
}

const VideoCallPanel = ({
  socket,
  appointmentId,
  role = 'user',
  remoteName = 'Clinician',
  canConnect = true,
  onStatusChange,
}) => {
  const localVideoRef = useRef(null)
  const remoteVideoRef = useRef(null)
  const pcRef = useRef(null)
  const localStreamRef = useRef(null)
  const pendingIceRef = useRef([])
  const wantCallRef = useRef(false)

  const [callState, setCallState] = useState('idle') // idle | connecting | connected | error
  const [micMuted, setMicMuted] = useState(false)
  const [camOff, setCamOff] = useState(false)
  const [remoteHasStream, setRemoteHasStream] = useState(false)
  const [mediaNotice, setMediaNotice] = useState('')

  const cleanupPeer = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.close()
      pcRef.current = null
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null
    }
    setRemoteHasStream(false)
    pendingIceRef.current = []
  }, [])

  const stopMedia = useCallback(() => {
    wantCallRef.current = false
    cleanupPeer()
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop())
      localStreamRef.current = null
    }
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null
    }
    setCallState('idle')
    onStatusChange?.('idle')
  }, [cleanupPeer, onStatusChange])

  const acquireMediaWithFallback = useCallback(async () => {
    if (localStreamRef.current) return localStreamRef.current
    if (!navigator?.mediaDevices?.getUserMedia) {
      setMediaNotice('Camera/Mic API unavailable — joined in receive-only mode.')
      return null
    }
    try {
      const avStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      })
      localStreamRef.current = avStream
      if (localVideoRef.current) localVideoRef.current.srcObject = avStream
      setMediaNotice('')
      return avStream
    } catch {
      try {
        const audioOnly = await navigator.mediaDevices.getUserMedia({
          video: false,
          audio: true,
        })
        localStreamRef.current = audioOnly
        setCamOff(true)
        setMediaNotice('Camera unavailable or busy — connected with audio only.')
        return audioOnly
      } catch {
        setMediaNotice(
          'Camera and microphone unavailable — joined in listen/view-only mode.'
        )
        return null
      }
    }
  }, [])

  const createPeer = useCallback(async () => {
    if (pcRef.current) return pcRef.current
    const stream = await acquireMediaWithFallback()

    const pc = new RTCPeerConnection(ICE_SERVERS)
    pcRef.current = pc

    if (stream) {
      stream.getTracks().forEach((track) => pc.addTrack(track, stream))
    }
    if (!stream || stream.getVideoTracks().length === 0) {
      pc.addTransceiver('video', { direction: 'recvonly' })
    }
    if (!stream || stream.getAudioTracks().length === 0) {
      pc.addTransceiver('audio', { direction: 'recvonly' })
    }

    pc.ontrack = (event) => {
      if (remoteVideoRef.current && event.streams?.[0]) {
        remoteVideoRef.current.srcObject = event.streams[0]
        setRemoteHasStream(true)
        setCallState('connected')
        onStatusChange?.('connected')
      }
    }

    pc.onicecandidate = (event) => {
      if (event.candidate && socket) {
        socket.emit('webrtc:ice', {
          appointmentId,
          candidate: event.candidate.toJSON
            ? event.candidate.toJSON()
            : event.candidate,
        })
      }
    }

    pc.onconnectionstatechange = () => {
      const st = pc.connectionState
      if (st === 'connected') {
        setCallState('connected')
        onStatusChange?.('connected')
      } else if (st === 'failed' || st === 'closed') {
        setCallState('idle')
        onStatusChange?.('idle')
      }
    }

    return pc
  }, [acquireMediaWithFallback, appointmentId, onStatusChange, socket])

  const sendOfferFromDoctor = useCallback(async () => {
    if (role !== 'doctor' || !socket || !canConnect) return
    const pc = await createPeer()
    if (!pc || pc.signalingState !== 'stable') return
    const offer = await pc.createOffer()
    await pc.setLocalDescription(offer)
    socket.emit('webrtc:offer', {
      appointmentId,
      sdp: { type: offer.type, sdp: offer.sdp },
    })
  }, [appointmentId, canConnect, createPeer, role, socket])

  const startCall = useCallback(async () => {
    if (!socket || !canConnect) return
    wantCallRef.current = true
    setCallState('connecting')
    onStatusChange?.('connecting')
    await createPeer()

    if (role === 'doctor') {
      await sendOfferFromDoctor()
    } else {
      socket.emit('webrtc:ready', { appointmentId })
    }
  }, [
    appointmentId,
    canConnect,
    createPeer,
    onStatusChange,
    role,
    sendOfferFromDoctor,
    socket,
  ])

  useEffect(() => {
    if (!socket) return

    const handlePeerReady = async () => {
      if (role === 'doctor' && wantCallRef.current) {
        cleanupPeer()
        await sendOfferFromDoctor()
      }
    }

    const handleOffer = async ({ sdp }) => {
      if (!canConnect || !sdp || role === 'doctor') return
      setCallState('connecting')
      cleanupPeer()
      const pc = await createPeer()
      if (!pc) return
      await pc.setRemoteDescription(new RTCSessionDescription(sdp))
      while (pendingIceRef.current.length) {
        const ice = pendingIceRef.current.shift()
        await pc.addIceCandidate(new RTCIceCandidate(ice))
      }
      const answer = await pc.createAnswer()
      await pc.setLocalDescription(answer)
      socket.emit('webrtc:answer', {
        appointmentId,
        sdp: { type: answer.type, sdp: answer.sdp },
      })
    }

    const handleAnswer = async ({ sdp }) => {
      if (!pcRef.current || !sdp || role !== 'doctor') return
      if (pcRef.current.signalingState === 'have-local-offer') {
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(sdp))
        while (pendingIceRef.current.length) {
          const ice = pendingIceRef.current.shift()
          await pcRef.current.addIceCandidate(new RTCIceCandidate(ice))
        }
      }
    }

    const handleIce = async ({ candidate }) => {
      if (!candidate) return
      if (pcRef.current?.remoteDescription) {
        try {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate))
        } catch {
          // Ignore stale ICE
        }
      } else {
        pendingIceRef.current.push(candidate)
      }
    }

    const handleHangup = () => {
      cleanupPeer()
      setCallState('idle')
      onStatusChange?.('idle')
    }

    socket.on('webrtc:ready', handlePeerReady)
    socket.on('webrtc:offer', handleOffer)
    socket.on('webrtc:answer', handleAnswer)
    socket.on('webrtc:ice', handleIce)
    socket.on('webrtc:hangup', handleHangup)

    return () => {
      socket.off('webrtc:ready', handlePeerReady)
      socket.off('webrtc:offer', handleOffer)
      socket.off('webrtc:answer', handleAnswer)
      socket.off('webrtc:ice', handleIce)
      socket.off('webrtc:hangup', handleHangup)
    }
  }, [
    appointmentId,
    canConnect,
    cleanupPeer,
    createPeer,
    onStatusChange,
    role,
    sendOfferFromDoctor,
    socket,
  ])

  useEffect(() => () => stopMedia(), [stopMedia])

  const toggleMic = () => {
    const stream = localStreamRef.current
    if (!stream) return
    const next = !micMuted
    stream.getAudioTracks().forEach((t) => {
      t.enabled = !next
    })
    setMicMuted(next)
  }

  const toggleCam = () => {
    const stream = localStreamRef.current
    if (!stream) return
    const next = !camOff
    stream.getVideoTracks().forEach((t) => {
      t.enabled = !next
    })
    setCamOff(next)
  }

  const endCall = () => {
    socket?.emit('webrtc:hangup', { appointmentId })
    stopMedia()
  }

  const hasLocalTracks = Boolean(localStreamRef.current)

  return (
    <div className='rounded-lg border border-[#DCE4E0] bg-white overflow-hidden'>
      <div className='flex items-center justify-between border-b border-[#EEF2F0] bg-[#F8FAF9] px-4 py-2.5'>
        <div className='flex items-center gap-2'>
          <span
            className={`h-2 w-2 rounded-sm ${
              callState === 'connected'
                ? 'bg-emerald-600'
                : callState === 'connecting'
                ? 'bg-amber-500'
                : 'bg-[#8EA39E]'
            }`}
          />
          <span className='font-mono-label text-xs font-medium text-[#111C1A]'>
            P2P VIDEO · {callState.toUpperCase()}
          </span>
        </div>
        <span className='font-mono-label text-[11px] text-[#526360]'>
          {remoteHasStream ? `Connected: ${remoteName}` : `Peer: ${remoteName}`}
        </span>
      </div>

      <div className='relative bg-[#111C1A] aspect-video w-full flex items-center justify-center'>
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className={`w-full h-full object-cover ${remoteHasStream ? 'block' : 'hidden'}`}
        />
        {!remoteHasStream && (
          <div className='text-center px-6'>
            <p className='text-sm font-medium text-[#EBF4F1]'>
              {canConnect
                ? callState === 'connecting'
                  ? `Waiting to pair WebRTC media with ${remoteName}...`
                  : `Ready to start video session with ${remoteName}`
                : 'Consultation is completed or cancelled.'}
            </p>
            <p className='mt-1 font-mono-label text-[11px] text-[#8EA39E]'>
              Direct browser-to-browser WebRTC · Falls back cleanly if camera is busy
            </p>
          </div>
        )}

        <video
          ref={localVideoRef}
          autoPlay
          muted
          playsInline
          className='absolute bottom-3 right-3 w-32 sm:w-40 aspect-video rounded border border-[#3C837B] bg-[#182623] object-cover'
        />
      </div>

      {mediaNotice && (
        <div className='border-t border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900'>
          {mediaNotice}
        </div>
      )}

      <div className='flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE4E0] bg-white px-4 py-3'>
        <div className='flex items-center gap-2'>
          <button
            type='button'
            onClick={toggleMic}
            disabled={!hasLocalTracks}
            className='rounded border border-[#DCE4E0] bg-[#F8FAF9] px-3 py-1.5 text-xs font-medium text-[#111C1A] hover:border-[#0D5C54] disabled:opacity-50'
          >
            {micMuted ? 'Unmute Mic' : 'Mute Mic'}
          </button>
          <button
            type='button'
            onClick={toggleCam}
            disabled={!hasLocalTracks}
            className='rounded border border-[#DCE4E0] bg-[#F8FAF9] px-3 py-1.5 text-xs font-medium text-[#111C1A] hover:border-[#0D5C54] disabled:opacity-50'
          >
            {camOff ? 'Enable Cam' : 'Disable Cam'}
          </button>
        </div>

        <div className='flex items-center gap-2'>
          {callState === 'idle' || callState === 'error' ? (
            <button
              type='button'
              disabled={!canConnect}
              onClick={startCall}
              className='rounded bg-[#0D5C54] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#09413B] disabled:opacity-50'
            >
              {role === 'doctor' ? 'Connect Video' : 'Join Video & Audio'}
            </button>
          ) : (
            <button
              type='button'
              onClick={endCall}
              className='rounded border border-red-600 bg-red-50 px-4 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100'
            >
              Disconnect Media
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default VideoCallPanel
