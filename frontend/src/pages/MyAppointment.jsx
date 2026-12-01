import React, { useCallback, useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppContext } from '../context/AppContext'
import axios from 'axios'
import { toast } from 'react-toastify'
import { assets } from '../assets/assets'

const MyAppointments = () => {
  const { backendUrl, token, getDoctorsData } = useContext(AppContext)
  const navigate = useNavigate()
  const [appointments, setAppointments] = useState([])
  const [payment, setPayment] = useState('')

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
                <p className='text-base font-semibold text-[#111C1A]'>
                  {item.docData?.name}
                </p>
                <p className='text-xs text-[#0D5C54] font-medium'>
                  {item.docData?.speciality}
                </p>

                <p className='mt-3 text-xs font-semibold text-[#3B4C48]'>
                  Clinic Address
                </p>
                <p className='text-xs'>
                  {item.docData?.address?.line1}
                  {item.docData?.address?.line2
                    ? `, ${item.docData.address.line2}`
                    : ''}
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

              <div className='flex flex-col gap-2 justify-end text-sm sm:min-w-44'>
                {!item.cancelled &&
                  !item.payment &&
                  !item.isCompleted &&
                  payment !== item._id && (
                    <button
                      type='button'
                      onClick={() => setPayment(item._id)}
                      className='rounded-md border border-[#0D5C54] bg-[#0D5C54] py-2 px-4 text-xs font-medium text-white transition hover:bg-[#09413B]'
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
    </div>
  )
}

export default MyAppointments
