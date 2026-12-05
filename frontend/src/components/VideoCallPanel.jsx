import React, { useCallback, useEffect, useRef, useState } from 'react'

const DEFAULT_ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
]

function formatDuration(totalSec) {
  const mins = String(Math.floor(totalSec / 60)).padStart(2, '0')
  const secs = String(totalSec % 60).padStart(2, '0')
  return `${mins}:${secs}`
}

const VideoCallPanel = ({
  socket,
  appointmentId,
  role = 'user',
  remoteName = 'Clinician',
  peerOnline = false,
  peerVideoReady = false,
  canConnect = true,
  iceServersUrl = '',
  iceHeaders = null,
  onCallStarted,
  onStatusChange,
}) => {
  const containerRef = useRef(null)
  const localVideoRef = useRef(null)
  const remoteVideoRef = useRef(null)

  const pcRef = useRef(null)
  const localStreamRef = useRef(null)
  const remoteStreamRef = useRef(new MediaStream())
  const pendingIceRef = useRef([])
  const wantCallRef = useRef(false)
  const peerVideoReadyRef = useRef(peerVideoReady)
  const iceConfigRef = useRef({
    iceServers: DEFAULT_ICE_SERVERS,
    iceCandidatePoolSize: 4,
  })
  const facingModeRef = useRef('user')
  const creatingOfferRef = useRef(false)

  const [callState, setCallState] = useState('idle') // idle | connecting | connected | error
  const [iceState, setIceState] = useState('new')
  const [hasTurnRelay, setHasTurnRelay] = useState(false)
  const [localPreviewActive, setLocalPreviewActive] = useState(false)
  const [micMuted, setMicMuted] = useState(false)
  const [camOff, setCamOff] = useState(false)
  const [facingMode, setFacingMode] = useState('user')
  const [remoteHasVideo, setRemoteHasVideo] = useState(false)
  const [remoteHasAudio, setRemoteHasAudio] = useState(false)
  const [needsTapToPlay, setNeedsTapToPlay] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [mediaNotice, setMediaNotice] = useState('')
  const [connectionHint, setConnectionHint] = useState('')

  useEffect(() => {
    peerVideoReadyRef.current = peerVideoReady
  }, [peerVideoReady])

  useEffect(() => {
    if (!iceServersUrl || !iceHeaders) return
    let cancelled = false
    fetch(iceServersUrl, { headers: iceHeaders })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.success && Array.isArray(data.iceServers)) {
          iceConfigRef.current = {
            iceServers: data.iceServers,
            iceCandidatePoolSize: 4,
          }
          setHasTurnRelay(Boolean(data.hasTurn))
        }
      })
      .catch(() => {
        // Keep STUN defaults silently
      })
    return () => {
      cancelled = true
    }
  }, [iceServersUrl, iceHeaders])

  useEffect(() => {
    if (callState !== 'connected') {
      setElapsedSeconds(0)
      return
    }
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [callState])

  useEffect(() => {
    if (callState !== 'connecting') {
      setConnectionHint('')
      return
    }
    const timer = setTimeout(() => {
      if (wantCallRef.current && callState === 'connecting') {
        setConnectionHint(
          hasTurnRelay
            ? 'Still negotiating NAT route — tap Reconnect Call if stalled.'
            : 'Taking longer than usual across networks — if phone is on 4G/5G and laptop on Wi-Fi, try same Wi-Fi or tap Reconnect.'
        )
      }
    }, 9000)
    return () => clearTimeout(timer)
  }, [callState, hasTurnRelay])

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  const attachLocalPreview = useCallback((stream) => {
    localStreamRef.current = stream
    setLocalPreviewActive(Boolean(stream))
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = stream || null
      if (stream) {
        localVideoRef.current.play().catch(() => {})
      }
    }
  }, [])

  const resetRemoteStream = useCallback(() => {
    remoteStreamRef.current = new MediaStream()
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null
    }
    setRemoteHasVideo(false)
    setRemoteHasAudio(false)
    setNeedsTapToPlay(false)
  }, [])

  const cleanupPeer = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.onicecandidate = null
      pcRef.current.ontrack = null
      pcRef.current.onconnectionstatechange = null
      pcRef.current.oniceconnectionstatechange = null
      pcRef.current.close()
      pcRef.current = null
    }
    resetRemoteStream()
    pendingIceRef.current = []
    setIceState('new')
  }, [resetRemoteStream])

  const stopMedia = useCallback(() => {
    wantCallRef.current = false
    cleanupPeer()
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop())
    }
    attachLocalPreview(null)
    setMicMuted(false)
    setCamOff(false)
    setMediaNotice('')
    setConnectionHint('')
    setCallState('idle')
    onStatusChange?.('idle')
  }, [attachLocalPreview, cleanupPeer, onStatusChange])

  const acquireMediaWithFallback = useCallback(
    async (requestedFacing = facingModeRef.current) => {
      if (localStreamRef.current) {
        attachLocalPreview(localStreamRef.current)
        return localStreamRef.current
      }
      if (!navigator?.mediaDevices?.getUserMedia) {
        setMediaNotice(
          'Camera/Mic unavailable in this browser context (requires HTTPS). Joined in view-only mode.'
        )
        return null
      }
      try {
        const avStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: requestedFacing },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        })
        attachLocalPreview(avStream)
        setCamOff(false)
        setMicMuted(false)
        setMediaNotice('')
        return avStream
      } catch {
        try {
          const audioOnly = await navigator.mediaDevices.getUserMedia({
            video: false,
            audio: true,
          })
          attachLocalPreview(audioOnly)
          setCamOff(true)
          setMicMuted(false)
          setMediaNotice(
            'Camera unavailable or permission denied — connected with microphone only.'
          )
          return audioOnly
        } catch {
          setMediaNotice(
            'Camera and microphone permissions blocked — connected in listen/view-only mode.'
          )
          return null
        }
      }
    },
    [attachLocalPreview]
  )

  const syncRemotePlayback = useCallback(() => {
    const videoEl = remoteVideoRef.current
    if (!videoEl) return
    videoEl.srcObject = remoteStreamRef.current
    videoEl
      .play()
      .then(() => {
        setNeedsTapToPlay(false)
      })
      .catch(() => {
        setNeedsTapToPlay(true)
      })
  }, [])

  const createPeer = useCallback(
    async ({ skipMediaWait = false } = {}) => {
      if (pcRef.current) return pcRef.current
      const stream = skipMediaWait
        ? localStreamRef.current
        : await acquireMediaWithFallback()

      const pc = new RTCPeerConnection(iceConfigRef.current)
      pcRef.current = pc

      if (stream) {
        stream.getTracks().forEach((track) => {
          pc.addTrack(track, stream)
        })
      }
      if (!stream || stream.getVideoTracks().length === 0) {
        pc.addTransceiver('video', { direction: 'recvonly' })
      }
      if (!stream || stream.getAudioTracks().length === 0) {
        pc.addTransceiver('audio', { direction: 'recvonly' })
      }

      pc.ontrack = (event) => {
        const incomingTracks = event.streams?.[0]
          ? event.streams[0].getTracks()
          : event.track
          ? [event.track]
          : []

        for (const tr of incomingTracks) {
          const existingSameId = remoteStreamRef.current
            .getTracks()
            .some((t) => t.id === tr.id)
          if (!existingSameId) {
            remoteStreamRef.current
              .getTracks()
              .filter((t) => t.kind === tr.kind)
              .forEach((oldTrack) => remoteStreamRef.current.removeTrack(oldTrack))
            remoteStreamRef.current.addTrack(tr)
          }
          if (tr.kind === 'video') {
            setRemoteHasVideo(true)
            tr.onunmute = () => {
              setRemoteHasVideo(true)
              syncRemotePlayback()
            }
          }
          if (tr.kind === 'audio') {
            setRemoteHasAudio(true)
          }
        }

        syncRemotePlayback()
        setCallState('connected')
        setConnectionHint('')
        onStatusChange?.('connected')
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

      pc.oniceconnectionstatechange = () => {
        const ice = pc.iceConnectionState
        setIceState(ice)
        if (ice === 'connected' || ice === 'completed') {
          setCallState('connected')
          setConnectionHint('')
          onStatusChange?.('connected')
        } else if (ice === 'failed') {
          setCallState('connecting')
          setConnectionHint(
            hasTurnRelay
              ? 'Media route failed — click Reconnect Call to restart ICE.'
              : 'Network NAT/firewall blocked direct video between phone & laptop. Connect both to the same Wi-Fi, or configure TURN keys on Render.'
          )
        }
      }

      pc.onconnectionstatechange = () => {
        const st = pc.connectionState
        if (st === 'connected') {
          setCallState('connected')
          setConnectionHint('')
          onStatusChange?.('connected')
        } else if (st === 'closed') {
          setCallState('idle')
          onStatusChange?.('idle')
        }
      }

      return pc
    },
    [
      acquireMediaWithFallback,
      appointmentId,
      hasTurnRelay,
      onStatusChange,
      socket,
      syncRemotePlayback,
    ]
  )

  const sendOfferFromDoctor = useCallback(
    async ({ iceRestart = false } = {}) => {
      if (role !== 'doctor' || !socket || !canConnect || !wantCallRef.current) {
        return
      }
      if (creatingOfferRef.current) return
      creatingOfferRef.current = true
      try {
        cleanupPeer()
        const pc = await createPeer()
        if (!pc) return
        const offer = await pc.createOffer(iceRestart ? { iceRestart: true } : undefined)
        await pc.setLocalDescription(offer)
        socket.emit('webrtc:offer', {
          appointmentId,
          sdp: { type: offer.type, sdp: offer.sdp },
        })
      } finally {
        creatingOfferRef.current = false
      }
    },
    [appointmentId, canConnect, cleanupPeer, createPeer, role, socket]
  )

  const startCall = useCallback(
    async (isReconnect = false) => {
      if (!socket || !canConnect) return
      wantCallRef.current = true
      setConnectionHint('')
      setCallState('connecting')
      onStatusChange?.('connecting')

      await acquireMediaWithFallback()
      onCallStarted?.()

      socket.emit('webrtc:ready', { appointmentId, active: true })

      if (role === 'doctor') {
        if (peerVideoReadyRef.current || isReconnect) {
          await sendOfferFromDoctor({ iceRestart: isReconnect })
        }
      }
    },
    [
      acquireMediaWithFallback,
      appointmentId,
      canConnect,
      onCallStarted,
      onStatusChange,
      role,
      sendOfferFromDoctor,
      socket,
    ]
  )

  const previewCamera = async () => {
    if (localPreviewActive) {
      if (wantCallRef.current) return
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop())
      }
      attachLocalPreview(null)
      return
    }
    await acquireMediaWithFallback()
  }

  useEffect(() => {
    if (!socket) return

    const handleConnect = () => {
      socket.emit('join:appointment', appointmentId, () => {
        if (wantCallRef.current) {
          socket.emit('webrtc:ready', { appointmentId, active: true })
        }
      })
    }

    const handlePeerReady = async ({ active }) => {
      if (active === false) return
      if (role === 'doctor' && wantCallRef.current) {
        await sendOfferFromDoctor()
      }
    }

    const handleOffer = async ({ sdp }) => {
      if (!canConnect || !sdp || role === 'doctor') return
      if (!wantCallRef.current) {
        // Patient hasn't tapped Join Video Call yet; do not run background getUserMedia.
        return
      }
      setCallState('connecting')
      cleanupPeer()
      const pc = await createPeer({ skipMediaWait: true })
      if (!pc) return
      await pc.setRemoteDescription(new RTCSessionDescription(sdp))
      while (pendingIceRef.current.length) {
        const ice = pendingIceRef.current.shift()
        try {
          await pc.addIceCandidate(new RTCIceCandidate(ice))
        } catch {
          // Ignore stale candidate
        }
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
          try {
            await pcRef.current.addIceCandidate(new RTCIceCandidate(ice))
          } catch {
            // Ignore stale candidate
          }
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
      if (wantCallRef.current) {
        setCallState('connecting')
        onStatusChange?.('connecting')
      } else {
        setCallState('idle')
        onStatusChange?.('idle')
      }
    }

    socket.on('connect', handleConnect)
    socket.on('webrtc:ready', handlePeerReady)
    socket.on('webrtc:offer', handleOffer)
    socket.on('webrtc:answer', handleAnswer)
    socket.on('webrtc:ice', handleIce)
    socket.on('webrtc:hangup', handleHangup)

    return () => {
      socket.off('connect', handleConnect)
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

  const flipCamera = async () => {
    if (!navigator?.mediaDevices?.getUserMedia) return
    const nextFacing = facingModeRef.current === 'user' ? 'environment' : 'user'
    facingModeRef.current = nextFacing
    setFacingMode(nextFacing)

    try {
      const nextStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: nextFacing }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      const newVideoTrack = nextStream.getVideoTracks()[0]
      if (!newVideoTrack) return

      const oldStream = localStreamRef.current
      if (oldStream) {
        oldStream.getVideoTracks().forEach((t) => {
          t.stop()
          oldStream.removeTrack(t)
        })
        oldStream.addTrack(newVideoTrack)
        attachLocalPreview(oldStream)
      } else {
        attachLocalPreview(nextStream)
      }

      const sender = pcRef.current
        ?.getSenders()
        ?.find((s) => s.track?.kind === 'video')
      if (sender) {
        await sender.replaceTrack(newVideoTrack)
      }
      setCamOff(false)
    } catch {
      facingModeRef.current = nextFacing === 'user' ? 'environment' : 'user'
      setFacingMode(facingModeRef.current)
      setMediaNotice('Only one camera is available on this device.')
    }
  }

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current?.requestFullscreen) {
        await containerRef.current.requestFullscreen()
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen()
      }
    } catch {
      // Ignore fullscreen denial
    }
  }

  const endCall = () => {
    socket?.emit('webrtc:hangup', { appointmentId })
    stopMedia()
  }

  const isCallActive = callState === 'connecting' || callState === 'connected'

  const peerPresenceText = peerVideoReady
    ? `${remoteName} is waiting in call`
    : peerOnline
    ? `${remoteName} is in this room`
    : `${remoteName} not in room yet`

  const stageTitle = !canConnect
    ? 'Consultation ended or cancelled'
    : !isCallActive && peerVideoReady
    ? `${remoteName} is ready in the video call`
    : isCallActive && !peerVideoReady
    ? `Waiting for ${remoteName} to tap Join Video Call...`
    : isCallActive && peerVideoReady
    ? `Connecting audio & video with ${remoteName}...`
    : `Ready to start video consult with ${remoteName}`

  const stageSub = !isCallActive && peerVideoReady
    ? 'Tap the green Join Video Call button below to share your camera and microphone.'
    : isCallActive && peerOnline && !peerVideoReady
    ? `${remoteName} has this page open — ask them to tap "Join Video Call" on their device.`
    : isCallActive
    ? `ICE state: ${iceState}${hasTurnRelay ? ' · TURN relay enabled' : ' · STUN P2P'}`
    : 'Test your camera preview first or tap Join Video Call whenever ready.'

  return (
    <div
      ref={containerRef}
      className='rounded-lg border border-[#DCE4E0] bg-white overflow-hidden'
    >
      {/* Top telemetry bar */}
      <div className='flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF2F0] bg-[#F8FAF9] px-4 py-2.5'>
        <div className='flex items-center gap-2'>
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              callState === 'connected'
                ? 'bg-emerald-600'
                : callState === 'connecting'
                ? 'bg-amber-500 animate-pulse'
                : peerVideoReady
                ? 'bg-emerald-500 animate-pulse'
                : 'bg-[#8EA39E]'
            }`}
          />
          <span className='font-mono-label text-xs font-semibold text-[#111C1A]'>
            {callState === 'connected'
              ? `LIVE · ${formatDuration(elapsedSeconds)}`
              : callState === 'connecting'
              ? 'CONNECTING VIDEO...'
              : peerVideoReady
              ? 'INCOMING CALL READY'
              : 'VIDEO READY'}
          </span>
        </div>

        <div className='flex items-center gap-2'>
          <span
            className={`font-mono-label rounded border px-2 py-0.5 text-[11px] font-medium ${
              peerVideoReady
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : peerOnline
                ? 'border-[#CFE0DA] bg-[#EBF4F1] text-[#0D5C54]'
                : 'border-[#DCE4E0] bg-white text-[#526360]'
            }`}
          >
            {peerPresenceText}
          </span>
          <button
            type='button'
            onClick={toggleFullscreen}
            title='Toggle fullscreen'
            className='rounded border border-[#DCE4E0] bg-white px-2 py-1 text-[11px] font-medium text-[#3B4C48] hover:border-[#0D5C54]'
          >
            {isFullscreen ? 'Exit Full' : 'Expand'}
          </button>
        </div>
      </div>

      {/* Incoming Call Banner */}
      {!isCallActive && peerVideoReady && canConnect && (
        <div className='flex flex-wrap items-center justify-between gap-3 border-b border-emerald-200 bg-emerald-50 px-4 py-3'>
          <p className='text-sm font-medium text-emerald-950'>
            <strong>{remoteName}</strong> joined video and is waiting for you.
          </p>
          <button
            type='button'
            onClick={() => startCall(false)}
            className='rounded-md bg-[#0D5C54] px-4 py-2 text-xs font-semibold text-white hover:bg-[#09413B]'
          >
            Accept &amp; Join Video
          </button>
        </div>
      )}

      {/* Video Stage — remoteVideo stays mounted without display:none for mobile WebKit compatibility */}
      <div className='relative bg-[#111C1A] aspect-video w-full overflow-hidden'>
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className='w-full h-full object-cover'
        />

        {!remoteHasVideo && (
          <div className='absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#111C1A]/95 text-center px-5'>
            {remoteHasAudio ? (
              <div className='space-y-2'>
                <span className='inline-block rounded border border-[#3C837B] bg-[#182623] px-3 py-1 font-mono-label text-xs text-[#CFE0DA]'>
                  AUDIO CONNECTED
                </span>
                <p className='text-base font-medium text-[#EBF4F1]'>
                  {remoteName} is connected (camera is off)
                </p>
              </div>
            ) : (
              <div className='max-w-md space-y-2'>
                <p className='text-base font-medium text-[#EBF4F1]'>
                  {stageTitle}
                </p>
                <p className='text-xs text-[#9BB2AC] leading-relaxed'>
                  {stageSub}
                </p>
                {connectionHint && (
                  <p className='mt-2 rounded border border-amber-400/40 bg-amber-950/60 px-3 py-2 text-xs text-amber-200'>
                    {connectionHint}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {needsTapToPlay && (remoteHasVideo || remoteHasAudio) && (
          <div className='absolute inset-0 z-20 flex items-center justify-center bg-black/55'>
            <button
              type='button'
              onClick={syncRemotePlayback}
              className='rounded-md bg-[#0D5C54] px-5 py-3 text-sm font-semibold text-white shadow-lg hover:bg-[#09413B]'
            >
              Tap to Enable Remote Audio &amp; Video
            </button>
          </div>
        )}

        {/* Picture-in-Picture Local Preview */}
        <div
          className={`absolute bottom-3 right-3 z-20 w-28 sm:w-40 aspect-video rounded-md overflow-hidden border border-[#3C837B] bg-[#182623] shadow-md transition-opacity ${
            localPreviewActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          <video
            ref={localVideoRef}
            autoPlay
            muted
            playsInline
            className={`w-full h-full object-cover ${
              facingMode === 'user' ? 'scale-x-[-1]' : ''
            }`}
          />
          <span className='absolute bottom-1 left-1.5 rounded bg-black/60 px-1.5 py-0.5 font-mono-label text-[10px] text-white'>
            You {camOff ? '(Cam Off)' : ''}
          </span>
        </div>
      </div>

      {mediaNotice && (
        <div className='border-t border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900'>
          {mediaNotice}
        </div>
      )}

      {/* Controls Bar */}
      <div className='flex flex-wrap items-center justify-between gap-2.5 border-t border-[#DCE4E0] bg-white px-4 py-3'>
        <div className='flex flex-wrap items-center gap-2'>
          {!isCallActive && (
            <button
              type='button'
              onClick={previewCamera}
              className='rounded-md border border-[#DCE4E0] bg-[#F8FAF9] px-3 py-2 text-xs font-medium text-[#111C1A] hover:border-[#0D5C54]'
            >
              {localPreviewActive ? 'Stop Preview' : 'Test Camera'}
            </button>
          )}
          <button
            type='button'
            onClick={toggleMic}
            disabled={!localPreviewActive}
            className={`rounded-md border px-3 py-2 text-xs font-medium transition disabled:opacity-45 ${
              micMuted
                ? 'border-red-300 bg-red-50 text-red-700'
                : 'border-[#DCE4E0] bg-[#F8FAF9] text-[#111C1A] hover:border-[#0D5C54]'
            }`}
          >
            {micMuted ? 'Unmute Mic' : 'Mute Mic'}
          </button>
          <button
            type='button'
            onClick={toggleCam}
            disabled={!localPreviewActive}
            className={`rounded-md border px-3 py-2 text-xs font-medium transition disabled:opacity-45 ${
              camOff
                ? 'border-red-300 bg-red-50 text-red-700'
                : 'border-[#DCE4E0] bg-[#F8FAF9] text-[#111C1A] hover:border-[#0D5C54]'
            }`}
          >
            {camOff ? 'Turn Cam On' : 'Turn Cam Off'}
          </button>
          <button
            type='button'
            onClick={flipCamera}
            disabled={!localPreviewActive}
            className='rounded-md border border-[#DCE4E0] bg-[#F8FAF9] px-3 py-2 text-xs font-medium text-[#111C1A] hover:border-[#0D5C54] disabled:opacity-45'
          >
            Flip Cam
          </button>
        </div>

        <div className='flex flex-wrap items-center gap-2'>
          {isCallActive && (
            <button
              type='button'
              onClick={() => startCall(true)}
              className='rounded-md border border-[#DCE4E0] bg-white px-3 py-2 text-xs font-medium text-[#3B4C48] hover:border-[#0D5C54]'
            >
              Reconnect
            </button>
          )}

          {!isCallActive ? (
            <button
              type='button'
              disabled={!canConnect || !socket}
              onClick={() => startCall(false)}
              className='rounded-md bg-[#0D5C54] px-4 py-2 text-xs font-semibold text-white hover:bg-[#09413B] disabled:opacity-50'
            >
              {peerVideoReady
                ? 'Join Video Call Now'
                : role === 'doctor'
                ? 'Start Video Call'
                : 'Join Video Call'}
            </button>
          ) : (
            <button
              type='button'
              onClick={endCall}
              className='rounded-md border border-red-600 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100'
            >
              End Call
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default VideoCallPanel
