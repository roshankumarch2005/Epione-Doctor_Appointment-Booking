import React, { useCallback, useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppContext } from '../context/AppContext'
import axios from 'axios'
import { toast } from 'react-toastify'
import { assets } from '../assets/assets'
import { downloadAppointmentIcs } from '../utils/icsExport'
import ShareInviteModal from '../components/ShareInviteModal'

const MyAppointments = () => {
  const { backendUrl, token, doctors, getDoctorsData } = useContext(AppContext)
  const navigate = useNavigate()
  const [appointments, setAppointments] = useState([])
  const [payment, setPayment] = useState('')
  const [shareTarget, setShareTarget] = useState(null)
  const [rescheduleTarget, setRescheduleTarget] = useState(null)
  const [reschedDays, setReschedDays] = useState([])
  const [reschedDayIdx, setReschedDayIdx] = useState(0)
  const [reschedTime, setReschedTime] = useState('')

  const months = [
    ' ',
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ]

  const slotDateFormat = (slotDate) => {
    const [day, month, year] = slotDate.split('_')
    return `${day} ${months[Number(month)]} ${year}`
  }

  const getUserAppointments = useCallback(async () => {
    try {
      const { data } = await axios.get(backendUrl + '/api/user/appointments', {
        headers: { token },
      })
      if (data.success) {
        setAppointments([...(data.appointments || [])].reverse())
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      console.log(error)
      toast.error(error.message)
    }
  }, [backendUrl, token])

  const cancelAppointment = async (appointmentId) => {
    try {
      const { data } = await axios.post(
        backendUrl + '/api/user/cancel-appointment',
        { appointmentId },
        { headers: { token } }
      )

      if (data.success) {
        toast.success(data.message)
        getUserAppointments()
        getDoctorsData()
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      console.log(error)
      toast.error(error.message)
    }
  }

  const initPay = (order) => {
    const options = {
      key: import.meta.env.VITE_RAZORPAY_KEY_ID,
      amount: order.amount,
      currency: order.currency,
      name: 'Epione Health Consultation',
      description: 'Appointment Payment',
      order_id: order.id,
      receipt: order.receipt,
      handler: async (response) => {
        try {
          const { data } = await axios.post(
            backendUrl + '/api/user/verifyRazorpay',
            response,
            { headers: { token } }
          )
          if (data.success) {
            toast.success(data.message)
            navigate('/my-appointments')
            getUserAppointments()
          } else {
            toast.error(data.message)
          }
        } catch (error) {
          console.log(error)
          toast.error(error.message)
        }
      },
    }
    const rzp = new window.Razorpay(options)
    rzp.open()
  }

  const appointmentRazorpay = async (appointmentId) => {
    try {
      const { data } = await axios.post(
        backendUrl + '/api/user/payment-razorpay',
        { appointmentId },
        { headers: { token } }
      )
      if (data.success) {
        initPay(data.order)
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      console.log(error)
      toast.error(error.message)
    }
  }

  useEffect(() => {
    if (token) {
      getUserAppointments()
    }
  }, [token, getUserAppointments])

  const openReschedule = (appt) => {
    const doc = doctors.find((d) => d._id === appt.docId)
    const booked = doc?.slots_booked || {}
    const today = new Date()
    const days = []

    for (let i = 0; i < 7; i++) {
      const cur = new Date(today)
      cur.setDate(today.getDate() + i)
      const end = new Date(cur)
      end.setHours(21, 0, 0, 0)
      if (i === 0) {
        cur.setHours(cur.getHours() > 10 ? cur.getHours() + 1 : 10)
        cur.setMinutes(cur.getMinutes() > 30 ? 30 : 0)
      } else {
        cur.setHours(10, 0, 0, 0)
      }
      const slots = []
      while (cur < end) {
        const slotTime = cur.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })
        const slotDate = `${cur.getDate()}_${cur.getMonth() + 1}_${cur.getFullYear()}`
        const taken = booked[slotDate]?.includes(slotTime)
        if (!taken) slots.push({ slotDate, slotTime, label: slotTime })
        cur.setMinutes(cur.getMinutes() + 30)
      }
      days.push({
        dateLabel: cur.toLocaleDateString(undefined, {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
        }),
        slots,
      })
    }

    setReschedDays(days)
    setReschedDayIdx(0)
    setReschedTime('')
    setRescheduleTarget(appt)
  }

  const submitReschedule = async () => {
    const chosenSlot = reschedDays[reschedDayIdx]?.slots.find(
      (s) => s.slotTime === reschedTime
    )
    if (!rescheduleTarget || !chosenSlot) {
      return toast.warning('Choose an open date and time slot')
    }
    try {
      const { data } = await axios.post(
        backendUrl + '/api/user/reschedule-appointment',
        {
          appointmentId: rescheduleTarget._id,
          slotDate: chosenSlot.slotDate,
          slotTime: chosenSlot.slotTime,
        },
        { headers: { token } }
      )
      if (data.success) {
        toast.success(data.message)
        setRescheduleTarget(null)
        getUserAppointments()
        getDoctorsData()
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      toast.error(error.message)
    }
  }

  return (
    <div className='py-10'>
      <div className='border-b border-[#DCE4E0] pb-4'>
        <p className='font-mono-label text-[11px] uppercase tracking-wider text-[#0D5C54]'>
          Schedule
        </p>
        <h1 className='font-serif-display mt-1 text-3xl text-[#111C1A]'>
          My Appointments
        </h1>
      </div>

      {appointments.length === 0 ? (
        <div className='mt-6 rounded-lg border border-dashed border-[#C7D3CE] bg-white p-10 text-center text-sm text-[#526360]'>
          No appointments booked yet. Browse the doctor directory to schedule a
          visit.
        </div>
      ) : (
        <div className='mt-6 space-y-4'>
          {appointments.map((item, index) => (
            <div
              key={item._id || index}
              className='flex flex-col sm:flex-row gap-5 rounded-lg border border-[#DCE4E0] bg-white p-5'
            >
              <img
                className='w-32 h-32 rounded-md object-cover object-top bg-[#EBF4F1] border border-[#DCE4E0]'
                src={item.docData?.image}
                alt={item.docData?.name || 'Doctor'}
              />

              <div className='flex-1 text-sm text-[#526360]'>
                <div className='flex flex-wrap items-center gap-2'>
                  <p className='text-base font-semibold text-[#111C1A]'>
                    {item.docData?.name}
                  </p>
                  <span className='font-mono-label rounded border border-[#CFE0DA] bg-[#EBF4F1] px-2 py-0.5 text-[10px] font-medium text-[#0D5C54]'>
                    {item.mode === 'video' ? 'VIDEO' : 'IN-CLINIC'}
                  </span>
                  {item.queueStatus === 'in-call' && !item.isCompleted && (
                    <span className='font-mono-label rounded border border-emerald-600 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800'>
                      DOCTOR READY
                    </span>
                  )}
                </div>
                <p className='text-xs text-[#0D5C54] font-medium'>
                  {item.docData?.speciality}
                </p>

                <p className='mt-3 text-xs font-semibold text-[#3B4C48]'>
                  {item.mode === 'video' ? 'Telehealth Room' : 'Clinic Address'}
                </p>
                <p className='text-xs'>
                  {item.mode === 'video'
                    ? 'Private P2P Video · Consultation Chat · AI Prescription PDF'
                    : `${item.docData?.address?.line1 || ''}${
                        item.docData?.address?.line2
                          ? `, ${item.docData.address.line2}`
                          : ''
                      }`}
                </p>

                <p className='mt-3 text-xs'>
                  <span className='font-semibold text-[#111C1A]'>
                    Date &amp; Time:{' '}
                  </span>
                  <span className='font-mono-label'>
                    {slotDateFormat(item.slotDate)} · {item.slotTime}
                  </span>
                </p>
              </div>

              <div className='flex flex-col gap-2 justify-end text-sm sm:min-w-48'>
                {!item.cancelled && (
                  <button
                    type='button'
                    onClick={() => navigate(`/consult/${item._id}`)}
                    className='rounded-md bg-[#0D5C54] py-2 px-4 text-xs font-semibold text-white transition hover:bg-[#09413B]'
                  >
                    {item.isCompleted
                      ? 'Open Chat & Rx'
                      : item.mode === 'video'
                      ? 'Enter Video Room'
                      : 'Open Consult Room'}
                  </button>
                )}

                {item.clinicalSummary && (
                  <button
                    type='button'
                    onClick={() => navigate(`/consult/${item._id}?tab=rx`)}
                    className='rounded-md border border-[#CFE0DA] bg-[#EBF4F1] py-2 px-4 text-xs font-semibold text-[#0D5C54] hover:border-[#0D5C54]'
                  >
                    View Rx &amp; SOAP
                  </button>
                )}

                {!item.cancelled &&
                  !item.payment &&
                  !item.isCompleted &&
                  payment !== item._id && (
                    <button
                      type='button'
                      onClick={() => setPayment(item._id)}
                      className='rounded-md border border-[#0D5C54] bg-white py-2 px-4 text-xs font-medium text-[#0D5C54] transition hover:bg-[#EBF4F1]'
                    >
                      Pay Online
                    </button>
                  )}

                {!item.cancelled &&
                  !item.payment &&
                  !item.isCompleted &&
                  payment === item._id && (
                    <button
                      type='button'
                      onClick={() => appointmentRazorpay(item._id)}
                      className='rounded-md border border-[#DCE4E0] bg-white py-2 px-4 flex items-center justify-center hover:border-[#0D5C54]'
                    >
                      <img
                        className='max-w-20 max-h-5'
                        src={assets.razorpay_logo}
                        alt='Pay with Razorpay'
                      />
                    </button>
                  )}

                {!item.cancelled && item.payment && !item.isCompleted && (
                  <span className='rounded-md border border-[#CFE0DA] bg-[#EBF4F1] py-2 px-4 text-center text-xs font-semibold text-[#0D5C54]'>
                    Paid
                  </span>
                )}

                {item.isCompleted && (
                  <span className='rounded-md border border-emerald-600 bg-emerald-50 py-2 px-4 text-center text-xs font-semibold text-emerald-700'>
                    Completed
                  </span>
                )}

                {!item.cancelled && !item.isCompleted && (
                  <div className='grid grid-cols-3 gap-1.5'>
                    <button
                      type='button'
                      onClick={() => setShareTarget(item)}
                      className='rounded-md border border-[#CFE0DA] bg-[#EBF4F1] py-2 px-1.5 text-[11px] font-semibold text-[#0D5C54] hover:border-[#0D5C54]'
                    >
                      Email Link
                    </button>
                    <button
                      type='button'
                      onClick={() => openReschedule(item)}
                      className='rounded-md border border-[#DCE4E0] bg-[#F8FAF9] py-2 px-1.5 text-[11px] font-medium text-[#111C1A] hover:border-[#0D5C54]'
                    >
                      Reschedule
                    </button>
                    <button
                      type='button'
                      onClick={() => downloadAppointmentIcs(item)}
                      className='rounded-md border border-[#DCE4E0] bg-[#F8FAF9] py-2 px-1.5 text-[11px] font-medium text-[#111C1A] hover:border-[#0D5C54]'
                    >
                      .ics
                    </button>
                  </div>
                )}

                {!item.cancelled && !item.isCompleted && (
                  <button
                    type='button'
                    onClick={() => cancelAppointment(item._id)}
                    className='rounded-md border border-[#DCE4E0] bg-white py-2 px-4 text-xs font-medium text-[#526360] transition hover:border-red-600 hover:bg-red-50 hover:text-red-700'
                  >
                    Cancel appointment
                  </button>
                )}

                {item.cancelled && !item.isCompleted && (
                  <span className='rounded-md border border-red-300 bg-red-50 py-2 px-4 text-center text-xs font-semibold text-red-700'>
                    Cancelled
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {rescheduleTarget && (
        <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4'>
          <div className='w-full max-w-lg rounded-lg border border-[#DCE4E0] bg-white p-6 space-y-4'>
            <div className='flex items-center justify-between border-b border-[#EEF2F0] pb-3'>
              <div>
                <p className='font-mono-label text-[11px] uppercase text-[#0D5C54]'>
                  Atomic Slot Swap
                </p>
                <h2 className='font-serif-display text-xl text-[#111C1A]'>
                  Reschedule with {rescheduleTarget.docData?.name}
                </h2>
              </div>
              <button
                type='button'
                onClick={() => setRescheduleTarget(null)}
                className='rounded border border-[#DCE4E0] px-2.5 py-1 text-xs'
              >
                Close
              </button>
            </div>

            <div className='flex gap-2 overflow-x-auto pb-1'>
              {reschedDays.map((day, idx) => (
                <button
                  key={idx}
                  type='button'
                  onClick={() => {
                    setReschedDayIdx(idx)
                    setReschedTime('')
                  }}
                  className={`shrink-0 rounded border px-3 py-2 text-xs font-medium ${
                    reschedDayIdx === idx
                      ? 'border-[#0D5C54] bg-[#0D5C54] text-white'
                      : 'border-[#DCE4E0] bg-[#F8FAF9] text-[#3B4C48]'
                  }`}
                >
                  {day.dateLabel}
                </button>
              ))}
            </div>

            <div className='grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto'>
              {reschedDays[reschedDayIdx]?.slots?.length ? (
                reschedDays[reschedDayIdx].slots.map((slot, idx) => (
                  <button
                    key={idx}
                    type='button'
                    onClick={() => setReschedTime(slot.slotTime)}
                    className={`font-mono-label rounded border px-2 py-2 text-xs ${
                      reschedTime === slot.slotTime
                        ? 'border-[#0D5C54] bg-[#EBF4F1] text-[#0D5C54] font-semibold'
                        : 'border-[#DCE4E0] bg-white text-[#526360]'
                    }`}
                  >
                    {slot.label}
                  </button>
                ))
              ) : (
                <p className='col-span-full text-xs text-[#6E7F7C]'>
                  No open slots on this date.
                </p>
              )}
            </div>

            <div className='flex justify-end gap-2 border-t border-[#EEF2F0] pt-4'>
              <button
                type='button'
                onClick={() => setRescheduleTarget(null)}
                className='rounded border border-[#DCE4E0] px-4 py-2 text-xs font-medium text-[#526360]'
              >
                Cancel
              </button>
              <button
                type='button'
                onClick={submitReschedule}
                className='rounded bg-[#0D5C54] px-5 py-2 text-xs font-semibold text-white hover:bg-[#09413B]'
              >
                Confirm New Slot
              </button>
            </div>
          </div>
        </div>
      )}

      {shareTarget && (
        <ShareInviteModal
          appointment={shareTarget}
          endpoint={`${backendUrl}/api/user/appointment/${shareTarget._id}/share-email`}
          authHeaders={{ token }}
          frontendBaseUrl={window.location.origin}
          onClose={() => setShareTarget(null)}
        />
      )}
    </div>
  )
}

export default MyAppointments
