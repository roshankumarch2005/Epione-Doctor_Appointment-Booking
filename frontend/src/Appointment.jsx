import React, { useCallback, useContext, useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { AppContext } from './context/AppContext'
import { assets } from './assets/assets'
import RelatedDoctors from './components/RelatedDoctors'
import axios from 'axios'
import { toast } from 'react-toastify'
import { createEpioneSocket } from './utils/socketClient'

const Appointment = () => {
  const { docId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { doctors, currencySymbol, backendUrl, token, getDoctorsData } =
    useContext(AppContext)
  const daysOfWeek = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']

  const triageState = location.state || {}

  const [docInfo, setDocInfo] = useState(null)
  const [docSlots, setDocSlots] = useState([])
  const [slotIndex, setSlotIndex] = useState(0)
  const [slotTime, setSlotTime] = useState('')
  const [mode, setMode] = useState('video')
  const [visitReason, setVisitReason] = useState(triageState.triageReason || '')

  const fetchDocInfo = useCallback(async () => {
    const doc = doctors.find((item) => item._id === docId)
    if (doc) {
      setDocInfo({ ...doc, slots_booked: doc.slots_booked || {} })
    }
  }, [doctors, docId])

  const getAvailableSlots = useCallback(() => {
    if (!docInfo) return
    setDocSlots([])

    const today = new Date()

    for (let i = 0; i < 7; i++) {
      const currentDate = new Date(today)
      currentDate.setDate(today.getDate() + i)

      const endTime = new Date(currentDate)
      endTime.setHours(21, 0, 0, 0)

      if (today.getDate() === currentDate.getDate()) {
        currentDate.setHours(
          currentDate.getHours() > 10 ? currentDate.getHours() + 1 : 10
        )
        currentDate.setMinutes(currentDate.getMinutes() > 30 ? 30 : 0)
      } else {
        currentDate.setHours(10)
        currentDate.setMinutes(0)
      }

      const timeSlots = []

      while (currentDate < endTime) {
        const formattedTime = currentDate.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })

        const day = currentDate.getDate()
        const month = currentDate.getMonth() + 1
        const year = currentDate.getFullYear()
        const slotDate = `${day}_${month}_${year}`

        const isSlotAvailable =
          !docInfo?.slots_booked?.[slotDate] ||
          !docInfo.slots_booked[slotDate].includes(formattedTime)

        if (isSlotAvailable) {
          timeSlots.push({
            datetime: new Date(currentDate),
            time: formattedTime,
          })
        }

        currentDate.setMinutes(currentDate.getMinutes() + 30)
      }

      setDocSlots((prev) => [...prev, timeSlots])
    }
  }, [docInfo])

  const bookAppointment = async () => {
    if (!token) {
      toast.warning('Sign in to book an appointment')
      return navigate('/login')
    }

    if (!docSlots[slotIndex]?.length || !slotTime) {
      return toast.warning('Please select an available time slot')
    }

    const date = docSlots[slotIndex][0].datetime
    const slotDate = `${date.getDate()}_${date.getMonth() + 1}_${date.getFullYear()}`

    try {
      const { data } = await axios.post(
        backendUrl + '/api/user/book-appointment',
        {
          docId,
          slotDate,
          slotTime,
          mode,
          triageSummary: visitReason.trim()
            ? {
                reason: visitReason.trim(),
                urgency: triageState.urgency || 'routine',
              }
            : null,
        },
        { headers: { token } }
      )
      if (data.success) {
        toast.success(data.message)
        getDoctorsData()
        if (mode === 'video' && data.appointmentId) {
          navigate(`/consult/${data.appointmentId}`)
        } else {
          navigate('/my-appointments')
        }
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      console.log(error)
      toast.error(error.message)
    }
  }

  useEffect(() => {
    if (!docId || !backendUrl) return
    const sock = createEpioneSocket({ backendUrl, token: token || '', role: 'user' })
    sock.on('connect', () => {
      sock.emit('watch:doctor', docId)
    })
    sock.on('slot:updated', (payload) => {
      if (payload?.docId === docId) {
        getDoctorsData()
      }
    })
    return () => {
      sock.emit('unwatch:doctor', docId)
      sock.disconnect()
    }
  }, [backendUrl, docId, getDoctorsData, token])

  useEffect(() => {
    if (!docSlots.length || !triageState?.preselectedSlot) return
    const { slotDate: targetDate, slotTime: targetTime } = triageState.preselectedSlot
    const dayIdx = docSlots.findIndex((dayList) => {
      const d = dayList?.[0]?.datetime
      if (!d) return false
      return `${d.getDate()}_${d.getMonth() + 1}_${d.getFullYear()}` === targetDate
    })
    if (dayIdx >= 0) {
      setSlotIndex(dayIdx)
      setSlotTime(targetTime)
    }
  }, [docSlots, triageState?.preselectedSlot])

  useEffect(() => {
    if (doctors.length > 0) {
      fetchDocInfo()
    }
  }, [doctors, fetchDocInfo])

  useEffect(() => {
    if (docInfo) {
      getAvailableSlots()
    }
  }, [docInfo, getAvailableSlots])

  const selectedDayLabel =
    docSlots[slotIndex]?.[0]?.datetime.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }) || ''

  return (
    docInfo && (
      <div className='py-8'>
        <div className='grid md:grid-cols-12 gap-6 items-start'>
          <div className='md:col-span-4 overflow-hidden rounded-lg border border-[#DCE4E0] bg-[#EBF4F1]'>
            <img
              className='w-full aspect-[4/3] md:aspect-square object-cover object-top'
              src={docInfo.image}
              alt={docInfo.name}
            />
          </div>

          <div className='md:col-span-8 rounded-lg border border-[#DCE4E0] bg-white p-6 sm:p-8'>
            <div className='flex flex-wrap items-center gap-2'>
              <h1 className='font-serif-display text-2xl sm:text-3xl text-[#111C1A]'>
                {docInfo.name}
              </h1>
              <img className='w-5' src={assets.verified_icon} alt='Verified' />
            </div>

            <div className='flex flex-wrap items-center gap-2 mt-2 text-sm text-[#526360]'>
              <span>
                {docInfo.degree} · {docInfo.speciality}
              </span>
              <span className='font-mono-label rounded border border-[#CFE0DA] bg-[#EBF4F1] px-2 py-0.5 text-xs text-[#0D5C54]'>
                {docInfo.experience}
              </span>
            </div>

            <div className='mt-5 border-t border-[#EEF2F0] pt-4'>
              <p className='flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0D5C54]'>
                Clinical Bio <img className='w-3.5' src={assets.info_icon} alt='' />
              </p>
              <p className='mt-2 text-sm leading-relaxed text-[#455653]'>
                {docInfo.about}
              </p>
            </div>

            <div className='mt-5 flex items-center justify-between border-t border-[#EEF2F0] pt-4 text-sm'>
              <span className='text-[#526360]'>Consultation Fee</span>
              <span className='font-mono-label text-lg font-semibold text-[#111C1A]'>
                {currencySymbol} {docInfo.fees}
              </span>
            </div>
          </div>
        </div>

        {/* Slot selector */}
        <div className='mt-8 rounded-lg border border-[#DCE4E0] bg-white p-6 sm:p-8'>
          <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#EEF2F0] pb-4'>
            <div>
              <p className='font-mono-label text-[11px] uppercase tracking-wider text-[#0D5C54]'>
                Availability
              </p>
              <h2 className='text-lg font-semibold text-[#111C1A]'>
                Select an appointment window
              </h2>
            </div>
            {slotTime && selectedDayLabel && (
              <span className='font-mono-label rounded border border-[#CFE0DA] bg-[#EBF4F1] px-3 py-1 text-xs font-medium text-[#0D5C54]'>
                Selected: {selectedDayLabel} · {slotTime}
              </span>
            )}
          </div>

          <div className='mt-5 flex gap-2.5 overflow-x-auto pb-1'>
            {docSlots.length > 0 &&
              docSlots.map((item, index) => (
                <button
                  type='button'
                  onClick={() => {
                    setSlotIndex(index)
                    setSlotTime('')
                  }}
                  key={index}
                  className={`min-w-20 rounded-md border px-3 py-3 text-center transition ${
                    slotIndex === index
                      ? 'border-[#0D5C54] bg-[#0D5C54] text-white'
                      : 'border-[#DCE4E0] bg-[#F8FAF9] text-[#3B4C48] hover:border-[#0D5C54]'
                  }`}
                >
                  <p className='font-mono-label text-[11px]'>
                    {item[0] && daysOfWeek[item[0].datetime.getDay()]}
                  </p>
                  <p className='mt-1 text-base font-semibold'>
                    {item[0] && item[0].datetime.getDate()}
                  </p>
                </button>
              ))}
          </div>

          <div className='mt-5 grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 gap-2.5'>
            {docSlots[slotIndex]?.length ? (
              docSlots[slotIndex].map((item, index) => (
                <button
                  type='button'
                  onClick={() => setSlotTime(item.time)}
                  key={index}
                  className={`font-mono-label rounded-md border px-3 py-2 text-xs font-medium transition ${
                    item.time === slotTime
                      ? 'border-[#0D5C54] bg-[#EBF4F1] text-[#0D5C54]'
                      : 'border-[#DCE4E0] bg-white text-[#526360] hover:border-[#0D5C54]'
                  }`}
                >
                  {item.time.toLowerCase()}
                </button>
              ))
            ) : (
              <p className='col-span-full text-sm text-[#6E7F7C]'>
                No open slots left for this day. Choose another date above.
              </p>
            )}
          </div>

          <div className='mt-6 border-t border-[#EEF2F0] pt-5 space-y-4'>
            <div className='grid sm:grid-cols-2 gap-4'>
              <div>
                <p className='font-mono-label text-[11px] uppercase tracking-wider text-[#0D5C54] mb-2'>
                  Consultation Mode
                </p>
                <div className='grid grid-cols-2 gap-2'>
                  <button
                    type='button'
                    onClick={() => setMode('video')}
                    className={`rounded-md border px-3 py-2 text-xs font-medium text-left transition ${
                      mode === 'video'
                        ? 'border-[#0D5C54] bg-[#EBF4F1] text-[#0D5C54]'
                        : 'border-[#DCE4E0] bg-white text-[#526360] hover:border-[#0D5C54]'
                    }`}
                  >
                    <p className='font-semibold'>Online Video</p>
                    <p className='text-[11px] opacity-80'>WebRTC + AI Rx</p>
                  </button>
                  <button
                    type='button'
                    onClick={() => setMode('in-person')}
                    className={`rounded-md border px-3 py-2 text-xs font-medium text-left transition ${
                      mode === 'in-person'
                        ? 'border-[#0D5C54] bg-[#EBF4F1] text-[#0D5C54]'
                        : 'border-[#DCE4E0] bg-white text-[#526360] hover:border-[#0D5C54]'
                    }`}
                  >
                    <p className='font-semibold'>In-Clinic Visit</p>
                    <p className='text-[11px] opacity-80'>OPD desk visit</p>
                  </button>
                </div>
              </div>

              <div>
                <p className='font-mono-label text-[11px] uppercase tracking-wider text-[#0D5C54] mb-2'>
                  Pre-Visit Note (Shared with Doctor)
                </p>
                <input
                  type='text'
                  value={visitReason}
                  onChange={(e) => setVisitReason(e.target.value)}
                  placeholder='Optional: brief symptom or follow-up reason...'
                  className='w-full rounded-md border border-[#DCE4E0] bg-[#F8FAF9] px-3 py-2.5 text-xs text-[#111C1A] focus:border-[#0D5C54] focus:bg-white focus:outline-none'
                />
              </div>
            </div>

            <div className='flex flex-wrap items-center justify-between gap-3 pt-1'>
              <button
                type='button'
                onClick={bookAppointment}
                className='rounded-md bg-[#0D5C54] px-8 py-3 text-sm font-medium text-white transition hover:bg-[#09413B]'
              >
                {mode === 'video' ? 'Book Video Consultation' : 'Confirm In-Clinic Visit'}
              </button>
              <span className='font-mono-label text-[11px] text-[#526360]'>
                Real-time slot sync active
              </span>
            </div>
          </div>
        </div>

        <RelatedDoctors speciality={docInfo.speciality} docId={docId} />
      </div>
    )
  )
}

export default Appointment
