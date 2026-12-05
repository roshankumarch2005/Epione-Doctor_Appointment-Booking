import React from 'react'
import { useContext, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { DoctorContext } from '../../context/DoctorContext'
import { AppContext } from '../../context/AppContext'
import { assets } from '../../assets/assets'

const DoctorAppointments = () => {

  const navigate = useNavigate()
  const { dToken, appointments, getAppointments, cancelAppointment, completeAppointment } = useContext(DoctorContext)
  const { slotDateFormat, calculateAge, currency } = useContext(AppContext)

  useEffect(() => {
    if (dToken) {
      getAppointments()
    }
  }, [dToken, getAppointments])

  return (
    <div className='w-full max-w-6xl m-5 '>

      <p className='mb-3 text-lg font-medium'>All Appointments</p>

      <div className='bg-white border rounded text-sm max-h-[80vh] overflow-y-scroll'>
        <div className='max-sm:hidden grid grid-cols-[0.5fr_2fr_1fr_1fr_2.5fr_1fr_1.6fr] gap-1 py-3 px-6 border-b'>
          <p>#</p>
          <p>Patient</p>
          <p>Mode / Pay</p>
          <p>Age</p>
          <p>Date & Time</p>
          <p>Fees</p>
          <p>Action</p>
        </div>
        {appointments.map((item, index) => (
          <div className='flex flex-wrap justify-between max-sm:gap-5 max-sm:text-base sm:grid grid-cols-[0.5fr_2fr_1fr_1fr_2.5fr_1fr_1.6fr] gap-1 items-center text-gray-500 py-3 px-6 border-b hover:bg-gray-50' key={item._id || index}>
            <p className='max-sm:hidden'>{index+1}</p>
            <div className='flex items-center gap-2'>
              <img src={item.userData.image} className='w-8 h-8 rounded object-cover' alt="" />
              <div>
                <p className='text-[#111C1A] font-medium'>{item.userData.name}</p>
                {item.queueStatus === 'waiting' && !item.isCompleted && !item.cancelled && (
                  <span className='font-mono-label text-[10px] text-[#0D5C54] font-semibold'>
                    IN WAITING ROOM
                  </span>
                )}
              </div>
            </div>
            <div className='flex flex-col gap-1 items-start'>
              <span className='font-mono-label text-[10px] border border-[#CFE0DA] bg-[#EBF4F1] text-[#0D5C54] px-1.5 py-0.5 rounded'>
                {item.mode === 'video' ? 'VIDEO' : 'CLINIC'}
              </span>
              <span className='text-[11px]'>
                {item.payment ? 'Online' : 'CASH'}
              </span>
            </div>
            <p className='max-sm:hidden'>{calculateAge(item.userData.dob)}</p>
            <p>{slotDateFormat(item.slotDate)}, {item.slotTime}</p>
            <p>{currency}{item.amount}</p>
            <div className='flex items-center gap-2'>
              {!item.cancelled && (
                <button
                  type='button'
                  onClick={() => navigate(`/doctor-consult/${item._id}`)}
                  className='rounded border border-[#0D5C54] bg-[#EBF4F1] px-2.5 py-1 text-xs font-semibold text-[#0D5C54] hover:bg-[#0D5C54] hover:text-white transition'
                >
                  {item.isCompleted ? 'Notes' : 'Consult'}
                </button>
              )}
              {item.cancelled
                ? <p className='text-red-500 text-xs font-medium'>Cancelled</p>
                : item.isCompleted
                  ? <p className='text-emerald-700 text-xs font-medium'>Completed</p>
                  : <div className='flex'>
                    <img onClick={() => cancelAppointment(item._id)} className='w-9 cursor-pointer' src={assets.cancel_icon} alt="" />
                    <img onClick={() => completeAppointment(item._id)} className='w-9 cursor-pointer' src={assets.tick_icon} alt="" />
                  </div>
              }
            </div>
          </div>
        ))}
      </div>

    </div>
  )
}

export default DoctorAppointments