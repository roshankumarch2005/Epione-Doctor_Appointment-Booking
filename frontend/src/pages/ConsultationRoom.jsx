import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import axios from 'axios'
import { toast } from 'react-toastify'
import { AppContext } from '../context/AppContext'
import VideoCallPanel from '../components/VideoCallPanel'
import ShareInviteModal from '../components/ShareInviteModal'
import { createEpioneSocket } from '../utils/socketClient'
import { downloadAppointmentIcs } from '../utils/icsExport'

const ConsultationRoom = () => {
  const { appointmentId } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { backendUrl, token, currencySymbol } = useContext(AppContext)

  const inviteToken = searchParams.get('invite') || ''
  const [showShareModal, setShowShareModal] = useState(false)

  const [appointment, setAppointment] = useState(null)
  const [queueInfo, setQueueInfo] = useState({ patientsAhead: 0, estimatedWaitMin: 0 })
  const [chatLocked, setChatLocked] = useState(false)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState(
    searchParams.get('tab') === 'rx' ? 'rx' : 'chat'
  )

  const [socket, setSocket] = useState(null)
  const [messages, setMessages] = useState([])
  const [chatText, setChatText] = useState('')
  const [chatFile, setChatFile] = useState(null)
  const [sending, setSending] = useState(false)
  const [peerOnline, setPeerOnline] = useState(false)
  const [peerVideoReady, setPeerVideoReady] = useState(false)
  const [peerTyping, setPeerTyping] = useState(false)
  const typingTimerRef = useRef(null)
  const chatEndRef = useRef(null)

  const fetchDetail = useCallback(async () => {
    if (!token && !inviteToken) return
    try {
      const headers = {}
      if (token) headers.token = token
      if (inviteToken) headers.invite = inviteToken

      const { data } = await axios.get(
        `${backendUrl}/api/user/appointment/${appointmentId}`,
        { headers }
      )
      if (data.success) {
        setAppointment(data.appointment)
        setMessages(data.appointment.messages || [])
        setQueueInfo(data.queueInfo || { patientsAhead: 0, estimatedWaitMin: 0 })
        setChatLocked(Boolean(data.chatLocked))
      } else {
        toast.error(data.message || 'Unable to load consultation')
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message)
    } finally {
      setLoading(false)
    }
  }, [appointmentId, backendUrl, inviteToken, token])

  useEffect(() => {
    if (!token && !inviteToken) {
      toast.warning('Please sign in or open a valid email invite link')
      navigate(`/login?redirect=${encodeURIComponent(`/consult/${appointmentId}`)}`)
      return
    }
    fetchDetail()
  }, [appointmentId, fetchDetail, inviteToken, navigate, token])

  useEffect(() => {
    if ((!token && !inviteToken) || !appointmentId) return
    const sock = createEpioneSocket({
      backendUrl,
      token: token || '',
      invite: inviteToken,
      role: 'user',
    })
    setSocket(sock)

    sock.on('connect', () => {
      sock.emit('join:appointment', appointmentId, (ack) => {
        if (ack?.ok) {
          setPeerOnline(Boolean(ack.doctorOnline))
          setPeerVideoReady(Boolean(ack.doctorVideoReady))
        }
      })
    })

    sock.on('consult:presence', (p) => {
      setPeerOnline(Boolean(p?.doctorOnline))
      setPeerVideoReady(Boolean(p?.doctorVideoReady))
    })

    sock.on('consult:peer-joined', ({ role }) => {
      if (role === 'doctor') setPeerOnline(true)
    })

    sock.on('consult:peer-left', ({ role }) => {
      if (role === 'doctor') {
        setPeerOnline(false)
        setPeerVideoReady(false)
      }
    })

    sock.on('chat:message', (msg) => {
      setMessages((prev) =>
        prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
      )
    })

    sock.on('chat:typing', ({ fromRole }) => {
      if (fromRole === 'doctor') {
        setPeerTyping(true)
        clearTimeout(typingTimerRef.current)
        typingTimerRef.current = setTimeout(() => setPeerTyping(false), 1800)
      }
    })

    sock.on('consult:state', (patch) => {
      setAppointment((prev) => (prev ? { ...prev, ...patch } : prev))
      if (patch.clinicalSummary) {
        toast.info('Clinician shared your updated summary & prescription.')
        setActiveTab('rx')
      }
    })

    sock.on('payment:updated', (patch) => {
      setAppointment((prev) => (prev ? { ...prev, ...patch } : prev))
    })

    return () => {
      clearTimeout(typingTimerRef.current)
      sock.disconnect()
      setSocket(null)
    }
  }, [appointmentId, backendUrl, inviteToken, token])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const iceHeaders = useMemo(
    () => ({
      ...(token ? { token } : {}),
      ...(inviteToken ? { invite: inviteToken } : {}),
    }),
    [token, inviteToken]
  )

  const enterLobby = async (silent = false) => {
    const isSilent = silent === true
    try {
      const headers = {}
      if (token) headers.token = token
      if (inviteToken) headers.invite = inviteToken

      const { data } = await axios.post(
        `${backendUrl}/api/user/appointment/${appointmentId}/queue-enter`,
        {},
        { headers }
      )
      if (data.success) {
        setAppointment((prev) =>
          prev ? { ...prev, queueStatus: data.queueStatus } : prev
        )
        if (!isSilent) toast.success('Entered virtual waiting room')
      } else if (!isSilent) {
        toast.error(data.message)
      }
    } catch (error) {
      if (!isSilent) toast.error(error.message)
    }
  }

  const sendMessage = async (e) => {
    e.preventDefault()
    if (!chatText.trim() && !chatFile) return
    setSending(true)
    try {
      const form = new FormData()
      form.append('text', chatText.trim())
      if (chatFile) form.append('file', chatFile)

      const headers = {}
      if (token) headers.token = token
      if (inviteToken) headers.invite = inviteToken

      const { data } = await axios.post(
        `${backendUrl}/api/user/appointment/${appointmentId}/message`,
        form,
        { headers }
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
        toast.error(data.message || 'Unable to send message')
      }
    } catch (error) {
      toast.error(error.message)
    } finally {
      setSending(false)
    }
  }

  if (loading) {
    return (
      <div className='py-12 text-center text-sm text-[#526360]'>
        Loading consultation room...
      </div>
    )
  }

  if (!appointment) {
    return (
      <div className='py-12 text-center'>
        <p className='text-sm text-[#526360]'>Appointment not found.</p>
        <button
          type='button'
          onClick={() => navigate('/my-appointments')}
          className='mt-3 rounded border border-[#DCE4E0] bg-white px-4 py-2 text-xs font-medium'
        >
          Back to My Appointments
        </button>
      </div>
    )
  }

  const summary = appointment.clinicalSummary
  const statusTag = appointment.cancelled
    ? 'CANCELLED'
    : appointment.isCompleted
    ? 'COMPLETED'
    : appointment.queueStatus?.toUpperCase() || 'SCHEDULED'

  return (
    <div className='py-8 space-y-6'>
      {/* Header strip */}
      <div className='flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-lg border border-[#DCE4E0] bg-white p-5 print:hidden'>
        <div className='flex items-center gap-4'>
          <img
            src={appointment.docData?.image}
            alt={appointment.docData?.name}
            className='w-14 h-14 rounded-md object-cover object-top border border-[#DCE4E0] bg-[#EBF4F1]'
          />
          <div>
            <div className='flex flex-wrap items-center gap-2'>
              <h1 className='font-serif-display text-2xl text-[#111C1A]'>
                {appointment.docData?.name}
              </h1>
              <span className='font-mono-label rounded border border-[#CFE0DA] bg-[#EBF4F1] px-2 py-0.5 text-[11px] font-medium text-[#0D5C54]'>
                {appointment.mode === 'video' ? 'VIDEO CONSULT' : 'CLINIC VISIT'}
              </span>
              <span className='font-mono-label rounded border border-[#DCE4E0] bg-[#F8FAF9] px-2 py-0.5 text-[11px] font-medium text-[#3B4C48]'>
                {statusTag}
              </span>
            </div>
            <p className='text-xs text-[#526360] mt-1'>
              {appointment.docData?.speciality} ·{' '}
              <span className='font-mono-label'>
                {appointment.slotDate?.replace(/_/g, '/')} at {appointment.slotTime}
              </span>{' '}
              · {currencySymbol} {appointment.amount} (
              {appointment.payment ? 'Paid' : 'Pending / Cash'})
            </p>
          </div>
        </div>

        <div className='flex flex-wrap items-center gap-2'>
          {!appointment.cancelled &&
            !appointment.isCompleted &&
            appointment.queueStatus === 'scheduled' && (
              <button
                type='button'
                onClick={() => enterLobby(false)}
                className='rounded bg-[#0D5C54] px-4 py-2 text-xs font-semibold text-white hover:bg-[#09413B]'
              >
                Check In to Waiting Room
              </button>
            )}
          {token && !appointment.cancelled && (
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
            onClick={() => downloadAppointmentIcs(appointment)}
            className='rounded border border-[#DCE4E0] bg-[#F8FAF9] px-3 py-2 text-xs font-medium text-[#111C1A] hover:border-[#0D5C54]'
          >
            Save .ics
          </button>
          <button
            type='button'
            onClick={() => navigate('/my-appointments')}
            className='rounded border border-[#DCE4E0] bg-white px-3 py-2 text-xs font-medium text-[#526360] hover:border-[#0D5C54]'
          >
            All Visits
          </button>
        </div>
      </div>

      {/* Virtual OPD Queue Banner */}
      {!appointment.cancelled && !appointment.isCompleted && (
        <div className='rounded-lg border border-[#CFE0DA] bg-[#EBF4F1] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 print:hidden'>
          <div className='text-xs text-[#111C1A]'>
            <span className='font-mono-label font-semibold text-[#0D5C54] uppercase mr-2'>
              Virtual OPD Queue
            </span>
            {appointment.queueStatus === 'in-call'
              ? 'Clinician has admitted you into the live consultation room.'
              : appointment.queueStatus === 'waiting'
              ? `You are checked in. Patients ahead: ${queueInfo.patientsAhead} (~${queueInfo.estimatedWaitMin} min est. wait).`
              : 'Click "Check In to Waiting Room" when ready to notify the doctor.'}
          </div>
          <span className='font-mono-label text-[11px] text-[#0D5C54]'>
            {peerVideoReady
              ? 'Doctor is live in video call'
              : peerOnline
              ? 'Doctor active in room'
              : 'Doctor offline / standby'}
          </span>
        </div>
      )}

      <div className='grid lg:grid-cols-12 gap-6 items-start'>
        {/* Left column: WebRTC Video + Visit Note */}
        <div className='lg:col-span-7 space-y-4 print:hidden'>
          <VideoCallPanel
            socket={socket}
            appointmentId={appointmentId}
            role='user'
            remoteName={appointment.docData?.name || 'Doctor'}
            peerOnline={peerOnline}
            peerVideoReady={peerVideoReady}
            iceServersUrl={`${backendUrl}/api/user/ice-servers`}
            iceHeaders={iceHeaders}
            onCallStarted={() => {
              if (
                !appointment.cancelled &&
                !appointment.isCompleted &&
                appointment.queueStatus === 'scheduled'
              ) {
                enterLobby(true)
              }
            }}
            canConnect={!appointment.cancelled && !appointment.isCompleted}
          />

          {appointment.triageSummary?.reason && (
            <div className='rounded-lg border border-[#DCE4E0] bg-white p-4'>
              <p className='font-mono-label text-[11px] uppercase tracking-wider text-[#0D5C54]'>
                Pre-Visit Intake Reason
              </p>
              <p className='mt-1.5 text-sm text-[#3B4C48]'>
                {appointment.triageSummary.reason}
              </p>
            </div>
          )}
        </div>

        {/* Right column: Chat Thread OR Post-Visit SOAP & Prescription */}
        <div className='lg:col-span-5 print:col-span-12'>
          <div className='rounded-lg border border-[#DCE4E0] bg-white overflow-hidden'>
            <div className='flex border-b border-[#DCE4E0] bg-[#F8FAF9] print:hidden'>
              <button
                type='button'
                onClick={() => setActiveTab('chat')}
                className={`flex-1 py-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition ${
                  activeTab === 'chat'
                    ? 'border-[#0D5C54] text-[#0D5C54] bg-white'
                    : 'border-transparent text-[#526360]'
                }`}
              >
                Consult Chat ({messages.length})
              </button>
              <button
                type='button'
                onClick={() => setActiveTab('rx')}
                className={`flex-1 py-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition ${
                  activeTab === 'rx'
                    ? 'border-[#0D5C54] text-[#0D5C54] bg-white'
                    : 'border-transparent text-[#526360]'
                }`}
              >
                Summary &amp; Rx {summary ? '✓' : ''}
              </button>
            </div>

            {activeTab === 'chat' ? (
              <div className='flex flex-col h-[470px]'>
                <div className='flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8FAF9]'>
                  {messages.length === 0 ? (
                    <p className='text-xs text-[#6E7F7C] text-center mt-10'>
                      Share symptoms, lab report images, or follow-up questions
                      directly with {appointment.docData?.name}.
                    </p>
                  ) : (
                    messages.map((m) => (
                      <div
                        key={m.id}
                        className={`flex flex-col ${
                          m.senderRole === 'user' ? 'items-end' : 'items-start'
                        }`}
                      >
                        <span className='font-mono-label text-[10px] text-[#6E7F7C] mb-0.5'>
                          {m.senderName} ·{' '}
                          {new Date(m.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        <div
                          className={`max-w-[85%] rounded-md border px-3 py-2 text-xs leading-relaxed ${
                            m.senderRole === 'user'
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
                              className={`mt-1.5 inline-block underline text-[11px] ${
                                m.senderRole === 'user'
                                  ? 'text-[#D1EAE4]'
                                  : 'text-[#0D5C54]'
                              }`}
                            >
                              View Uploaded Report ↗
                            </a>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                  {peerTyping && (
                    <p className='font-mono-label text-[11px] text-[#0D5C54]'>
                      Clinician is typing...
                    </p>
                  )}
                  <div ref={chatEndRef} />
                </div>

                {chatLocked ? (
                  <div className='border-t border-[#DCE4E0] bg-[#F8FAF9] px-4 py-3 text-xs text-[#526360]'>
                    Follow-up thread is locked (48h post-visit window ended or visit cancelled).
                  </div>
                ) : (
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
                        placeholder='Write message or report note...'
                        className='flex-1 rounded border border-[#DCE4E0] bg-[#F8FAF9] px-3 py-2 text-xs focus:border-[#0D5C54] focus:bg-white focus:outline-none'
                      />
                      <button
                        type='submit'
                        disabled={sending}
                        className='rounded bg-[#0D5C54] px-4 py-2 text-xs font-medium text-white hover:bg-[#09413B] disabled:opacity-50'
                      >
                        Send
                      </button>
                    </div>
                    <div className='flex items-center justify-between text-[11px] text-[#526360]'>
                      <label className='cursor-pointer hover:text-[#0D5C54]'>
                        <span>+ Attach Lab Report / Photo</span>
                        <input
                          type='file'
                          accept='image/*,.pdf'
                          onChange={(e) => setChatFile(e.target.files?.[0] || null)}
                          className='hidden'
                        />
                      </label>
                      {chatFile && (
                        <span className='font-mono-label truncate max-w-44 text-[#0D5C54]'>
                          {chatFile.name}
                        </span>
                      )}
                    </div>
                  </form>
                )}
              </div>
            ) : (
              <div className='p-5 space-y-4'>
                {!summary ? (
                  <div className='py-10 text-center text-xs text-[#526360]'>
                    No finalized prescription yet. Once your doctor ends and
                    finalizes the visit, your SOAP note and medication checklist
                    will appear here immediately.
                  </div>
                ) : (
                  <>
                    <div className='flex items-center justify-between border-b border-[#EEF2F0] pb-3'>
                      <div>
                        <p className='font-mono-label text-[11px] uppercase text-[#0D5C54]'>
                          After-Visit Clinical Summary
                        </p>
                        <p className='text-sm font-semibold text-[#111C1A]'>
                          {appointment.docData?.name} ({appointment.docData?.speciality})
                        </p>
                      </div>
                      <button
                        type='button'
                        onClick={() => window.print()}
                        className='rounded border border-[#DCE4E0] bg-[#F8FAF9] px-3 py-1.5 text-xs font-medium text-[#111C1A] hover:border-[#0D5C54] print:hidden'
                      >
                        Print / Save PDF
                      </button>
                    </div>

                    <div className='grid grid-cols-1 gap-2.5 text-xs'>
                      {['subjective', 'objective', 'assessment', 'plan'].map(
                        (key) => (
                          <div
                            key={key}
                            className='rounded border border-[#E5ECE9] bg-[#F8FAF9] p-3'
                          >
                            <p className='font-mono-label text-[10px] uppercase text-[#0D5C54] mb-1'>
                              {key}
                            </p>
                            <p className='text-[#111C1A] leading-relaxed'>
                              {summary.soap?.[key]}
                            </p>
                          </div>
                        )
                      )}
                    </div>

                    {summary.prescription?.length > 0 && (
                      <div>
                        <p className='font-mono-label text-[11px] uppercase text-[#0D5C54] mb-2'>
                          Prescribed Medications
                        </p>
                        <div className='border border-[#DCE4E0] rounded overflow-hidden'>
                          <table className='w-full text-xs text-left'>
                            <thead className='bg-[#F8FAF9] border-b border-[#DCE4E0]'>
                              <tr>
                                <th className='px-3 py-2 font-semibold'>Medicine</th>
                                <th className='px-3 py-2 font-semibold'>Dose</th>
                                <th className='px-3 py-2 font-semibold'>Schedule</th>
                              </tr>
                            </thead>
                            <tbody className='divide-y divide-[#EEF2F0]'>
                              {summary.prescription.map((rx, idx) => (
                                <tr key={idx}>
                                  <td className='px-3 py-2 font-medium text-[#111C1A]'>
                                    {rx.medicine}
                                    {rx.instructions && (
                                      <p className='text-[11px] text-[#526360] font-normal'>
                                        {rx.instructions}
                                      </p>
                                    )}
                                  </td>
                                  <td className='px-3 py-2 font-mono-label'>{rx.dosage}</td>
                                  <td className='px-3 py-2'>
                                    {rx.frequency} ({rx.duration})
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {summary.patientChecklist?.length > 0 && (
                      <div className='rounded border border-[#CFE0DA] bg-[#EBF4F1] p-3.5 text-xs'>
                        <p className='font-mono-label text-[11px] uppercase text-[#0D5C54] mb-1.5'>
                          Care Action Plan
                        </p>
                        <ul className='list-disc pl-4 space-y-1 text-[#111C1A]'>
                          {summary.patientChecklist.map((step, i) => (
                            <li key={i}>{step}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {summary.redFlags?.length > 0 && (
                      <div className='rounded border border-red-200 bg-red-50 p-3 text-xs text-red-900'>
                        <p className='font-semibold'>When to seek urgent care</p>
                        <p className='mt-0.5'>{summary.redFlags.join(' ')}</p>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {showShareModal && (
        <ShareInviteModal
          appointment={appointment}
          endpoint={`${backendUrl}/api/user/appointment/${appointmentId}/share-email`}
          authHeaders={{ token }}
          frontendBaseUrl={window.location.origin}
          onClose={() => setShowShareModal(false)}
        />
      )}
    </div>
  )
}

export default ConsultationRoom
