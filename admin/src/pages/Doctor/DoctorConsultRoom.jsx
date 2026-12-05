import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import { io } from 'socket.io-client'
import { toast } from 'react-toastify'
import { DoctorContext } from '../../context/DoctorContext'
import { AppContext } from '../../context/AppContext'
import VideoCallPanel from '../../components/VideoCallPanel'
import ShareInviteModal from '../../components/ShareInviteModal'

const DoctorConsultRoom = () => {
  const { appointmentId } = useParams()
  const navigate = useNavigate()
  const { dToken, backendUrl, getAppointments } = useContext(DoctorContext)
  const { slotDateFormat, calculateAge, currency } = useContext(AppContext)

  const [appointment, setAppointment] = useState(null)
  const [showShareModal, setShowShareModal] = useState(false)
  const [longitudinalBrief, setLongitudinalBrief] = useState(null)
  const [chatLocked, setChatLocked] = useState(false)
  const [loading, setLoading] = useState(true)
  const [rightTab, setRightTab] = useState('scribe') // brief | scribe | soap

  const [socket, setSocket] = useState(null)
  const [messages, setMessages] = useState([])
  const [chatText, setChatText] = useState('')
  const [chatFile, setChatFile] = useState(null)
  const [sendingMsg, setSendingMsg] = useState(false)
  const [patientOnline, setPatientOnline] = useState(false)
  const [patientVideoReady, setPatientVideoReady] = useState(false)

  // Live Scribe state
  const [transcript, setTranscript] = useState([])
  const [scribeInsights, setScribeInsights] = useState(null)
  const [listening, setListening] = useState(false)
  const [interimText, setInterimText] = useState('')
  const [manualLine, setManualLine] = useState('')
  const [manualSpeaker, setManualSpeaker] = useState('Patient')
  const [analyzingScribe, setAnalyzingScribe] = useState(false)
  const recognitionRef = useRef(null)

  // SOAP & Prescription state
  const [doctorNotes, setDoctorNotes] = useState('')
  const [soapDraft, setSoapDraft] = useState({
    subjective: '',
    objective: '',
    assessment: '',
    plan: '',
  })
  const [rxList, setRxList] = useState([])
  const [checklist, setChecklist] = useState([])
  const [redFlags, setRedFlags] = useState([])
  const [generatingSoap, setGeneratingSoap] = useState(false)

  const syncFromSummary = useCallback((summary) => {
    if (!summary) return
    setSoapDraft(
      summary.soap || { subjective: '', objective: '', assessment: '', plan: '' }
    )
    setRxList(summary.prescription || [])
    setChecklist(summary.patientChecklist || [])
    setRedFlags(summary.redFlags || [])
    if (summary.doctorNotes) setDoctorNotes(summary.doctorNotes)
  }, [])

  const fetchDetail = useCallback(async () => {
    if (!dToken) return
    try {
      const { data } = await axios.get(
        `${backendUrl}/api/doctor/appointment/${appointmentId}`,
        { headers: { Authorization: `Bearer ${dToken}` } }
      )
      if (data.success) {
        setAppointment(data.appointment)
        setMessages(data.appointment.messages || [])
        setTranscript(data.appointment.transcript || [])
        setLongitudinalBrief(data.longitudinalBrief || null)
        setChatLocked(Boolean(data.chatLocked))
        if (data.appointment.clinicalSummary) {
          syncFromSummary(data.appointment.clinicalSummary)
        }
      } else {
        toast.error(data.message || 'Unable to load consult room')
      }
    } catch (error) {
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }, [appointmentId, backendUrl, dToken, syncFromSummary])

  useEffect(() => {
    fetchDetail()
  }, [fetchDetail])

  useEffect(() => {
    if (!dToken || !appointmentId) return
    const sock = io(backendUrl, {
      auth: { token: dToken, role: 'doctor' },
      transports: ['websocket', 'polling'],
    })
    setSocket(sock)

    sock.on('connect', () => {
      sock.emit('join:appointment', appointmentId, (ack) => {
        if (ack?.ok) {
          setPatientOnline(Boolean(ack.patientOnline))
          setPatientVideoReady(Boolean(ack.patientVideoReady))
        }
      })
    })

    sock.on('consult:presence', (p) => {
      setPatientOnline(Boolean(p?.patientOnline))
      setPatientVideoReady(Boolean(p?.patientVideoReady))
    })

    sock.on('consult:peer-joined', ({ role }) => {
      if (role === 'user') setPatientOnline(true)
    })

    sock.on('consult:peer-left', ({ role }) => {
      if (role === 'user') {
        setPatientOnline(false)
        setPatientVideoReady(false)
      }
    })

    sock.on('chat:message', (msg) => {
      setMessages((prev) =>
        prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
      )
    })

    sock.on('scribe:updated', (payload) => {
      if (payload?.transcript) setTranscript(payload.transcript)
      if (payload?.insights) setScribeInsights(payload.insights)
    })

    sock.on('consult:state', (patch) => {
      setAppointment((prev) => (prev ? { ...prev, ...patch } : prev))
      if (patch.clinicalSummary) syncFromSummary(patch.clinicalSummary)
    })

    return () => {
      sock.disconnect()
      setSocket(null)
    }
  }, [appointmentId, backendUrl, dToken, syncFromSummary])

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
    }
  }, [])

  const pushTranscriptChunk = useCallback(
    async (speaker, text) => {
      if (!text?.trim()) return
      setAnalyzingScribe(true)
      try {
        const { data } = await axios.post(
          `${backendUrl}/api/doctor/appointment/${appointmentId}/scribe/analyze`,
          { chunk: { speaker, text: text.trim() } },
          { headers: { Authorization: `Bearer ${dToken}` } }
        )
        if (data.success) {
          setTranscript(data.transcript || [])
          setScribeInsights(data.insights || null)
        }
      } catch (error) {
        toast.error(error.message)
      } finally {
        setAnalyzingScribe(false)
      }
    },
    [appointmentId, backendUrl, dToken]
  )

  const toggleVoiceScribe = () => {
    const SpeechRec =
      window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRec) {
      return toast.info(
        'Browser speech recognition is unavailable here; use the dialogue input below to feed Live Scribe.'
      )
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop()
      setListening(false)
      setInterimText('')
      return
    }

    const rec = new SpeechRec()
    rec.continuous = true
    rec.interimResults = true
    rec.lang = 'en-IN'

    rec.onresult = (event) => {
      let interim = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i]
        if (res.isFinal) {
          const phrase = res[0].transcript.trim()
          if (phrase) pushTranscriptChunk('Consultation Voice', phrase)
        } else {
          interim += res[0].transcript
        }
      }
      setInterimText(interim)
    }

    rec.onerror = () => {
      setListening(false)
    }
    rec.onend = () => {
      setListening(false)
      setInterimText('')
    }

    recognitionRef.current = rec
    rec.start()
    setListening(true)
  }

  const iceHeaders = useMemo(
    () => (dToken ? { Authorization: `Bearer ${dToken}` } : null),
    [dToken]
  )

  const admitPatient = async (silent = false) => {
    const isSilent = silent === true
    try {
      const { data } = await axios.post(
        `${backendUrl}/api/doctor/appointment/${appointmentId}/admit`,
        {},
        { headers: { Authorization: `Bearer ${dToken}` } }
      )
      if (data.success) {
        setAppointment((prev) =>
          prev
            ? { ...prev, queueStatus: data.queueStatus, callMeta: data.callMeta }
            : prev
        )
        if (!isSilent) toast.success('Patient admitted into live consultation room')
      }
    } catch (error) {
      if (!isSilent) toast.error(error.message)
    }
  }

  const sendMessage = async (e) => {
    e.preventDefault()
    if (!chatText.trim() && !chatFile) return
    setSendingMsg(true)
    try {
      const form = new FormData()
      form.append('text', chatText.trim())
      if (chatFile) form.append('file', chatFile)

      const { data } = await axios.post(
        `${backendUrl}/api/doctor/appointment/${appointmentId}/message`,
        form,
        { headers: { Authorization: `Bearer ${dToken}` } }
      )
      if (data.success && data.messageItem) {
        setMessages((prev) =>
          prev.some((m) => m.id === data.messageItem.id)
            ? prev
            : [...prev, data.messageItem]
        )
        setChatText('')
        setChatFile(null)
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      toast.error(error.message)
    } finally {
      setSendingMsg(false)
    }
  }

  const generateSoapDraft = async () => {
    setGeneratingSoap(true)
    try {
      const { data } = await axios.post(
        `${backendUrl}/api/doctor/appointment/${appointmentId}/finalize-consult`,
        { doctorNotes, saveOnlyDraft: true },
        { headers: { Authorization: `Bearer ${dToken}` } }
      )
      if (data.success) {
        syncFromSummary(data.appointment?.clinicalSummary)
        setRightTab('soap')
        toast.success('SOAP summary & prescription draft generated')
      }
    } catch (error) {
      toast.error(error.message)
    } finally {
      setGeneratingSoap(false)
    }
  }

  const finalizeAndSendRx = async () => {
    setGeneratingSoap(true)
    try {
      const hasEditedSoap = Object.values(soapDraft).some((v) => v?.trim())
      const payload = {
        doctorNotes,
        saveOnlyDraft: false,
        customSummary: hasEditedSoap
          ? {
              soap: soapDraft,
              prescription: rxList.filter((r) => r.medicine?.trim()),
              patientChecklist: checklist,
              redFlags,
            }
          : null,
      }
      const { data } = await axios.post(
        `${backendUrl}/api/doctor/appointment/${appointmentId}/finalize-consult`,
        payload,
        { headers: { Authorization: `Bearer ${dToken}` } }
      )
      if (data.success) {
        setAppointment(data.appointment)
        syncFromSummary(data.appointment?.clinicalSummary)
        getAppointments()
        toast.success('Visit finalized & prescription published to patient')
      }
    } catch (error) {
      toast.error(error.message)
    } finally {
      setGeneratingSoap(false)
    }
  }

  if (loading) {
    return <div className='p-8 text-sm text-[#526360]'>Opening consult room...</div>
  }

  if (!appointment) {
    return (
      <div className='p-8 text-sm text-[#526360]'>
        Appointment not found.
      </div>
    )
  }

  return (
    <div className='w-full max-w-6xl m-5 space-y-5'>
      {/* Header strip */}
      <div className='flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#DCE4E0] bg-white p-5'>
        <div className='flex items-center gap-3.5'>
          <img
            src={appointment.userData?.image}
            alt=''
            className='w-12 h-12 rounded-md object-cover border border-[#DCE4E0] bg-[#EBF4F1]'
          />
          <div>
            <div className='flex flex-wrap items-center gap-2'>
              <h1 className='text-lg font-semibold text-[#111C1A]'>
                {appointment.userData?.name}
              </h1>
              <span className='font-mono-label rounded border border-[#CFE0DA] bg-[#EBF4F1] px-2 py-0.5 text-[11px] font-medium text-[#0D5C54]'>
                {appointment.mode === 'video' ? 'VIDEO CONSULT' : 'CLINIC VISIT'}
              </span>
              <span className='font-mono-label rounded border border-[#DCE4E0] bg-[#F8FAF9] px-2 py-0.5 text-[11px] font-medium text-[#3B4C48]'>
                {appointment.queueStatus?.toUpperCase()}
              </span>
            </div>
            <p className='text-xs text-[#526360] mt-0.5'>
              Age {calculateAge(appointment.userData?.dob)} ·{' '}
              {slotDateFormat(appointment.slotDate)}, {appointment.slotTime} ·{' '}
              {currency}
              {appointment.amount} ({appointment.payment ? 'Paid Online' : 'Cash / Pending'})
            </p>
          </div>
        </div>

        <div className='flex flex-wrap items-center gap-2'>
          {!appointment.cancelled &&
            !appointment.isCompleted &&
            appointment.queueStatus !== 'in-call' && (
              <button
                type='button'
                onClick={() => admitPatient(false)}
                className='rounded bg-[#0D5C54] px-4 py-2 text-xs font-semibold text-white hover:bg-[#09413B]'
              >
                Admit Patient to Call
              </button>
            )}
          <span className='font-mono-label rounded border border-[#DCE4E0] bg-[#F8FAF9] px-2.5 py-1.5 text-[11px] text-[#526360]'>
            {patientVideoReady
              ? 'Patient ready in video'
              : patientOnline
              ? 'Patient in room'
              : 'Patient waiting / offline'}
          </span>
          {!appointment.cancelled && (
            <button
              type='button'
              onClick={() => setShowShareModal(true)}
              className='rounded border border-[#0D5C54] bg-[#EBF4F1] px-3 py-2 text-xs font-semibold text-[#0D5C54] hover:bg-[#DCECE6]'
            >
              Email Call Link
            </button>
          )}
          <button
            type='button'
            onClick={() => navigate('/doctor-appointments')}
            className='rounded border border-[#DCE4E0] bg-white px-3 py-2 text-xs font-medium text-[#526360] hover:border-[#0D5C54]'
          >
            Back
          </button>
        </div>
      </div>

      <div className='grid lg:grid-cols-12 gap-5 items-start'>
        {/* Left: Video + Chat */}
        <div className='lg:col-span-6 space-y-4'>
          <VideoCallPanel
            socket={socket}
            appointmentId={appointmentId}
            role='doctor'
            remoteName={appointment.userData?.name || 'Patient'}
            peerOnline={patientOnline}
            peerVideoReady={patientVideoReady}
            iceServersUrl={`${backendUrl}/api/doctor/ice-servers`}
            iceHeaders={iceHeaders}
            onCallStarted={() => {
              if (
                !appointment.cancelled &&
                !appointment.isCompleted &&
                appointment.queueStatus !== 'in-call'
              ) {
                admitPatient(true)
              }
            }}
            canConnect={!appointment.cancelled && !appointment.isCompleted}
          />

          <div className='rounded-lg border border-[#DCE4E0] bg-white overflow-hidden'>
            <div className='border-b border-[#DCE4E0] bg-[#F8FAF9] px-4 py-2.5 flex items-center justify-between'>
              <span className='font-mono-label text-xs font-semibold text-[#111C1A]'>
                CONSULTATION CHAT ({messages.length})
              </span>
              {chatLocked && (
                <span className='text-[11px] text-[#526360]'>Read-only</span>
              )}
            </div>

            <div className='h-60 overflow-y-auto p-3.5 space-y-2.5 bg-[#F8FAF9]'>
              {messages.length === 0 ? (
                <p className='text-xs text-[#6E7F7C] text-center mt-8'>
                  No messages yet. Patient reports and follow-up notes appear here live.
                </p>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${
                      m.senderRole === 'doctor' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <span className='font-mono-label text-[10px] text-[#6E7F7C] mb-0.5'>
                      {m.senderName}
                    </span>
                    <div
                      className={`max-w-[85%] rounded border px-3 py-2 text-xs ${
                        m.senderRole === 'doctor'
                          ? 'border-[#0D5C54] bg-[#0D5C54] text-white'
                          : 'border-[#DCE4E0] bg-white text-[#111C1A]'
                      }`}
                    >
                      {m.text && <p>{m.text}</p>}
                      {m.attachmentUrl && (
                        <a
                          href={m.attachmentUrl}
                          target='_blank'
                          rel='noopener noreferrer'
                          className='mt-1 inline-block underline text-[11px]'
                        >
                          Open Attachment ↗
                        </a>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {!chatLocked && (
              <form
                onSubmit={sendMessage}
                className='border-t border-[#DCE4E0] bg-white p-3 space-y-2'
              >
                <div className='flex gap-2'>
                  <input
                    type='text'
                    value={chatText}
                    onChange={(e) => {
                      setChatText(e.target.value)
                      socket?.emit('chat:typing', { appointmentId })
                    }}
                    placeholder='Reply to patient...'
                    className='flex-1 rounded border border-[#DCE4E0] bg-[#F8FAF9] px-3 py-2 text-xs focus:border-[#0D5C54] focus:bg-white focus:outline-none'
                  />
                  <button
                    type='submit'
                    disabled={sendingMsg}
                    className='rounded bg-[#0D5C54] px-4 py-2 text-xs font-medium text-white hover:bg-[#09413B]'
                  >
                    Send
                  </button>
                </div>
                <div className='flex items-center justify-between text-[11px] text-[#526360]'>
                  <label className='cursor-pointer hover:text-[#0D5C54]'>
                    <span>+ Attach Advice / File</span>
                    <input
                      type='file'
                      onChange={(e) => setChatFile(e.target.files?.[0] || null)}
                      className='hidden'
                    />
                  </label>
                  {chatFile && (
                    <span className='font-mono-label text-[#0D5C54]'>
                      {chatFile.name}
                    </span>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Right: Brief | Live AI Scribe | SOAP & Rx */}
        <div className='lg:col-span-6 rounded-lg border border-[#DCE4E0] bg-white overflow-hidden'>
          <div className='flex border-b border-[#DCE4E0] bg-[#F8FAF9]'>
            {[
              { id: 'brief', label: 'Patient Brief' },
              { id: 'scribe', label: 'Live AI Scribe' },
              { id: 'soap', label: 'SOAP & Rx' },
            ].map((t) => (
              <button
                key={t.id}
                type='button'
                onClick={() => setRightTab(t.id)}
                className={`flex-1 py-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition ${
                  rightTab === t.id
                    ? 'border-[#0D5C54] text-[#0D5C54] bg-white'
                    : 'border-transparent text-[#526360]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {rightTab === 'brief' && (
            <div className='p-5 space-y-4 text-xs'>
              <div className='rounded border border-[#CFE0DA] bg-[#EBF4F1] p-4'>
                <p className='font-mono-label text-[11px] uppercase text-[#0D5C54] mb-1.5'>
                  Pre-Visit Intake Reason
                </p>
                <p className='text-sm text-[#111C1A]'>
                  {appointment.triageSummary?.reason ||
                    'No pre-visit symptom note provided.'}
                </p>
                {appointment.triageSummary?.urgency && (
                  <p className='font-mono-label mt-1.5 text-[11px] text-[#0D5C54]'>
                    Triage Priority: {appointment.triageSummary.urgency.toUpperCase()}
                  </p>
                )}
              </div>

              <div className='rounded border border-[#DCE4E0] bg-[#F8FAF9] p-4'>
                <p className='font-mono-label text-[11px] uppercase text-[#0D5C54] mb-2'>
                  Longitudinal Clinic Memory ({longitudinalBrief?.totalPriorVisits || 0} Prior Visits)
                </p>
                <ul className='list-disc pl-4 space-y-1.5 text-[#3B4C48]'>
                  {(longitudinalBrief?.briefBullets || []).map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {rightTab === 'scribe' && (
            <div className='p-5 space-y-4 text-xs'>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <button
                  type='button'
                  onClick={toggleVoiceScribe}
                  className={`rounded px-4 py-2 text-xs font-semibold transition ${
                    listening
                      ? 'border border-red-600 bg-red-50 text-red-700'
                      : 'bg-[#0D5C54] text-white hover:bg-[#09413B]'
                  }`}
                >
                  {listening ? 'Stop Voice Scribe' : 'Start Live Voice Scribe'}
                </button>
                <button
                  type='button'
                  onClick={generateSoapDraft}
                  disabled={generatingSoap}
                  className='rounded border border-[#0D5C54] bg-[#EBF4F1] px-4 py-2 text-xs font-semibold text-[#0D5C54] hover:bg-[#DCECE6] disabled:opacity-50'
                >
                  {generatingSoap ? 'Generating...' : 'Generate SOAP & Rx Draft →'}
                </button>
              </div>

              {interimText && (
                <div className='rounded border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900'>
                  Listening: {interimText}
                </div>
              )}

              {/* Live extracted entities */}
              <div className='rounded border border-[#CFE0DA] bg-[#F8FAF9] p-4 space-y-2.5'>
                <div className='flex items-center justify-between'>
                  <p className='font-mono-label text-[11px] uppercase text-[#0D5C54]'>
                    Real-Time Clinical Extraction
                  </p>
                  {analyzingScribe && (
                    <span className='font-mono-label text-[10px] text-[#0D5C54]'>
                      Updating...
                    </span>
                  )}
                </div>
                <p>
                  <span className='font-semibold text-[#111C1A]'>Chief Complaint: </span>
                  {scribeInsights?.chiefComplaint ||
                    appointment.triageSummary?.reason ||
                    'Awaiting dialogue'}
                </p>
                {scribeInsights?.symptoms?.length > 0 && (
                  <p>
                    <span className='font-semibold text-[#111C1A]'>Symptoms: </span>
                    {scribeInsights.symptoms.join(', ')}
                  </p>
                )}
                {scribeInsights?.allergiesOrMeds?.length > 0 && (
                  <p>
                    <span className='font-semibold text-[#111C1A]'>Meds / Allergies: </span>
                    {scribeInsights.allergiesOrMeds.join(', ')}
                  </p>
                )}
                {scribeInsights?.followUpQuestions?.length > 0 && (
                  <div>
                    <p className='font-semibold text-[#111C1A] mb-1'>
                      Suggested Follow-Up Checks:
                    </p>
                    <ul className='list-disc pl-4 space-y-0.5 text-[#3B4C48]'>
                      {scribeInsights.followUpQuestions.map((q, idx) => (
                        <li key={idx}>{q}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Live Transcript Feed + Manual Dialogue Input */}
              <div className='rounded border border-[#DCE4E0] bg-[#F8FAF9] p-3 max-h-44 overflow-y-auto space-y-1.5'>
                {transcript.length === 0 ? (
                  <p className='text-[#6E7F7C] text-center py-4'>
                    Transcript lines appear here as you speak or add dialogue notes below.
                  </p>
                ) : (
                  transcript.map((line) => (
                    <p key={line.id} className='text-[#111C1A]'>
                      <span className='font-mono-label font-semibold text-[#0D5C54] mr-1.5'>
                        [{line.speaker}]
                      </span>
                      {line.text}
                    </p>
                  ))
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  if (!manualLine.trim()) return
                  pushTranscriptChunk(manualSpeaker, manualLine)
                  setManualLine('')
                }}
                className='flex gap-2'
              >
                <select
                  value={manualSpeaker}
                  onChange={(e) => setManualSpeaker(e.target.value)}
                  className='rounded border border-[#DCE4E0] bg-white px-2.5 py-2 text-xs'
                >
                  <option value='Patient'>Patient</option>
                  <option value='Doctor'>Doctor</option>
                </select>
                <input
                  type='text'
                  value={manualLine}
                  onChange={(e) => setManualLine(e.target.value)}
                  placeholder='Log spoken line (e.g. Fever 101F 2d, prescribe Azithromycin 500mg)...'
                  className='flex-1 rounded border border-[#DCE4E0] bg-[#F8FAF9] px-3 py-2 text-xs focus:border-[#0D5C54] focus:bg-white focus:outline-none'
                />
                <button
                  type='submit'
                  className='rounded border border-[#DCE4E0] bg-white px-3 py-2 text-xs font-medium hover:border-[#0D5C54]'
                >
                  Add
                </button>
              </form>
            </div>
          )}

          {rightTab === 'soap' && (
            <div className='p-5 space-y-4 text-xs'>
              <div>
                <label className='block font-mono-label text-[11px] uppercase text-[#0D5C54] mb-1'>
                  Clinician Shorthand Notes
                </label>
                <div className='flex gap-2'>
                  <input
                    type='text'
                    value={doctorNotes}
                    onChange={(e) => setDoctorNotes(e.target.value)}
                    placeholder='e.g. BP 126/82, tension headache, Paracetamol 650mg BD 3d'
                    className='flex-1 rounded border border-[#DCE4E0] bg-[#F8FAF9] px-3 py-2 text-xs focus:border-[#0D5C54] focus:bg-white focus:outline-none'
                  />
                  <button
                    type='button'
                    onClick={generateSoapDraft}
                    disabled={generatingSoap}
                    className='rounded border border-[#0D5C54] bg-[#EBF4F1] px-3 py-2 font-semibold text-[#0D5C54]'
                  >
                    AI Draft
                  </button>
                </div>
              </div>

              <div className='grid grid-cols-1 gap-2.5'>
                {['subjective', 'objective', 'assessment', 'plan'].map((field) => (
                  <div key={field}>
                    <label className='block font-mono-label text-[10px] uppercase text-[#526360] mb-1'>
                      {field}
                    </label>
                    <textarea
                      rows={2}
                      value={soapDraft[field] || ''}
                      onChange={(e) =>
                        setSoapDraft((prev) => ({
                          ...prev,
                          [field]: e.target.value,
                        }))
                      }
                      className='w-full rounded border border-[#DCE4E0] bg-[#F8FAF9] p-2 text-xs focus:border-[#0D5C54] focus:bg-white focus:outline-none'
                    />
                  </div>
                ))}
              </div>

              <div>
                <div className='flex items-center justify-between mb-1.5'>
                  <span className='font-mono-label text-[11px] uppercase text-[#0D5C54]'>
                    Prescription Rows ({rxList.length})
                  </span>
                  <button
                    type='button'
                    onClick={() =>
                      setRxList((prev) => [
                        ...prev,
                        {
                          medicine: '',
                          dosage: '',
                          frequency: 'Twice daily',
                          duration: '5 days',
                          instructions: 'After meals',
                        },
                      ])
                    }
                    className='rounded border border-[#DCE4E0] px-2.5 py-1 text-[11px] font-medium hover:border-[#0D5C54]'
                  >
                    + Add Medicine
                  </button>
                </div>

                <div className='space-y-2'>
                  {rxList.map((rx, idx) => (
                    <div
                      key={idx}
                      className='grid grid-cols-12 gap-1.5 items-center rounded border border-[#DCE4E0] bg-[#F8FAF9] p-2'
                    >
                      <input
                        placeholder='Medicine'
                        value={rx.medicine || ''}
                        onChange={(e) => {
                          const next = [...rxList]
                          next[idx] = { ...rx, medicine: e.target.value }
                          setRxList(next)
                        }}
                        className='col-span-4 rounded border border-[#DCE4E0] bg-white px-2 py-1 text-xs'
                      />
                      <input
                        placeholder='Dose'
                        value={rx.dosage || ''}
                        onChange={(e) => {
                          const next = [...rxList]
                          next[idx] = { ...rx, dosage: e.target.value }
                          setRxList(next)
                        }}
                        className='col-span-3 rounded border border-[#DCE4E0] bg-white px-2 py-1 text-xs'
                      />
                      <input
                        placeholder='Frequency'
                        value={rx.frequency || ''}
                        onChange={(e) => {
                          const next = [...rxList]
                          next[idx] = { ...rx, frequency: e.target.value }
                          setRxList(next)
                        }}
                        className='col-span-4 rounded border border-[#DCE4E0] bg-white px-2 py-1 text-xs'
                      />
                      <button
                        type='button'
                        onClick={() =>
                          setRxList((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className='col-span-1 text-center text-red-600 font-bold'
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className='flex justify-end gap-2 border-t border-[#EEF2F0] pt-3'>
                <button
                  type='button'
                  onClick={finalizeAndSendRx}
                  disabled={generatingSoap}
                  className='rounded bg-[#0D5C54] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#09413B] disabled:opacity-60'
                >
                  {appointment.isCompleted
                    ? 'Update Prescription & Notify Patient'
                    : 'Finalize Visit & Send Prescription'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {showShareModal && (
        <ShareInviteModal
          appointment={appointment}
          endpoint={`${backendUrl}/api/doctor/appointment/${appointmentId}/share-email`}
          authHeaders={{ Authorization: `Bearer ${dToken}` }}
          frontendBaseUrl={import.meta.env.VITE_FRONTEND_URL || 'http://localhost:5173'}
          onClose={() => setShowShareModal(false)}
        />
      )}
    </div>
  )
}

export default DoctorConsultRoom
