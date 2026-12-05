import React, { useEffect } from 'react'
import { assets } from '../../assets/assets'
import { useContext } from 'react'
import { AdminContext } from '../../context/AdminContext'
import { AppContext } from '../../context/AppContext'

const AllAppointments = () => {

  const { aToken, appointments, cancelAppointment, getAllAppointments } = useContext(AdminContext)
  const { calculateAge, slotDateFormat, currency } = useContext(AppContext)

  useEffect(() => {
    if (aToken) {
      getAllAppointments()
    }
  }, [aToken, getAllAppointments])

  return (
    <div className='w-full max-w-6xl m-5 space-y-4'>
      <div className='rounded-lg border border-[#CFE0DA] bg-[#EBF4F1] px-4 py-3 text-xs text-[#111C1A] flex flex-wrap items-center justify-between gap-2'>
        <div>
          <span className='font-mono-label font-semibold text-[#0D5C54] uppercase mr-2'>
            Admin View
          </span>
          To join a patient&apos;s live Video Consult &amp; AI Scribe room, sign out and log in via{' '}
          <strong>Switch to Doctor Sign In</strong> using that clinician&apos;s email (view emails or reset passwords under <strong>Doctors List</strong>).
        </div>
      </div>

      <p className='text-lg font-medium'>All Appointments</p>

      <div className='bg-white border rounded text-sm max-h-[80vh] overflow-y-scroll'>
        <div className='hidden sm:grid grid-cols-[0.5fr_2.5fr_1fr_2.5fr_2.5fr_1fr_1fr] grid-flow-col py-3 px-6 border-b'>
          <p>#</p>
          <p>Patient</p>
          <p>Age</p>
          <p>Date & Time</p>
          <p>Doctor</p>
          <p>Fees</p>
          <p>Action</p>
        </div>
        {appointments.map((item, index) => (
          <div className='flex flex-wrap justify-between max-sm:gap-2 sm:grid sm:grid-cols-[0.5fr_2.5fr_1fr_2.5fr_2.5fr_1fr_1fr] items-center text-gray-500 py-3 px-6 border-b hover:bg-gray-50' key={item._id || index}>
            <p className='max-sm:hidden'>{index + 1}</p>
            <div className='flex items-center gap-2'>
              <img src={item.userData.image} className='w-8 h-8 rounded object-cover' alt="" />
              <div>
                <p className='text-[#111C1A] font-medium'>{item.userData.name}</p>
                <span className='font-mono-label text-[10px] border border-[#CFE0DA] bg-[#EBF4F1] text-[#0D5C54] px-1.5 py-0.5 rounded'>
                  {item.mode === 'video' ? 'VIDEO' : 'CLINIC'}
                </span>
              </div>
            </div>
            <p className='max-sm:hidden'>{calculateAge(item.userData.dob)}</p>
            <p>{slotDateFormat(item.slotDate)} {item.slotTime}</p>
            <div className='flex items-center gap-2'>
              <img src={item.docData.image} className='w-8 h-8 rounded object-cover bg-gray-200' alt="" /> <p>{item.docData.name}</p>
            </div>
            <p>{currency}{item.amount}</p>
            {item.cancelled ? <p className='text-red-400 text-xs font-medium'>Cancelled</p>
              : item.isCompleted ? <p className='text-green-500 text-xs font-medium'>Completed</p> :
                <img onClick={() => cancelAppointment(item._id)} className='w-10 cursor-pointer' src={assets.cancel_icon} alt="" />}
          </div>
        ))}
      </div>

    </div>
  )
}

export default AllAppointments