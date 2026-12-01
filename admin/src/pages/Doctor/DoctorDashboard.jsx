import React from 'react'
import { useContext } from 'react'
import { useEffect } from 'react'
import { DoctorContext } from '../../context/DoctorContext'
import { assets } from '../../assets/assets'
import { AppContext } from '../../context/AppContext'

const DoctorDashboard = () => {

  const { dToken, dashData, getDashData, cancelAppointment, completeAppointment } = useContext(DoctorContext)
  const { slotDateFormat, currency } = useContext(AppContext)


  useEffect(() => {

    if (dToken) {
      getDashData()
    }

  }, [dToken, getDashData])

  return dashData && (
    <div className='m-5'>

      <div className='flex flex-wrap gap-4'>
        <div className='flex items-center gap-3 bg-white p-4 min-w-52 rounded-lg border border-[#DCE4E0]'>
          <img className='w-12' src={assets.earning_icon} alt="" />
          <div>
            <p className='text-xl font-semibold text-[#111C1A]'>{currency} {dashData.earnings}</p>
            <p className='text-xs text-[#526360]'>Earnings</p>
          </div>
        </div>
        <div className='flex items-center gap-3 bg-white p-4 min-w-52 rounded-lg border border-[#DCE4E0]'>
          <img className='w-12' src={assets.appointments_icon} alt="" />
          <div>
            <p className='text-xl font-semibold text-[#111C1A]'>{dashData.appointments}</p>
            <p className='text-xs text-[#526360]'>Appointments</p>
          </div>
        </div>
        <div className='flex items-center gap-3 bg-white p-4 min-w-52 rounded-lg border border-[#DCE4E0]'>
          <img className='w-12' src={assets.patients_icon} alt="" />
          <div>
            <p className='text-xl font-semibold text-[#111C1A]'>{dashData.patients}</p>
            <p className='text-xs text-[#526360]'>Patients</p></div>
        </div>
      </div>

      <div className='bg-white rounded-lg border border-[#DCE4E0] mt-8 overflow-hidden'>
        <div className='flex items-center gap-2.5 px-5 py-3.5 border-b border-[#DCE4E0] bg-[#F8FAF9]'>
          <img src={assets.list_icon} alt="" />
          <p className='font-semibold text-sm text-[#111C1A]'>Latest Bookings</p>
        </div>

        <div className='divide-y divide-[#EEF2F0]'>
          {dashData.latestAppointments.slice(0, 5).map((item, index) => (
            <div className='flex items-center px-6 py-3 gap-3 hover:bg-gray-100' key={index}>
              <img className='rounded-full w-10' src={item.userData.image} alt="" />
              <div className='flex-1 text-sm'>
                <p className='text-gray-800 font-medium'>{item.userData.name}</p>
                <p className='text-gray-600 '>Booking on {slotDateFormat(item.slotDate)}</p>
              </div>
              {item.cancelled
                ? <p className='text-red-400 text-xs font-medium'>Cancelled</p>
                : item.isCompleted
                  ? <p className='text-green-500 text-xs font-medium'>Completed</p>
                  : <div className='flex'>
                    <img onClick={() => cancelAppointment(item._id)} className='w-10 cursor-pointer' src={assets.cancel_icon} alt="" />
                    <img onClick={() => completeAppointment(item._id)} className='w-10 cursor-pointer' src={assets.tick_icon} alt="" />
                  </div>
              }
            </div>
          ))}
        </div>
      </div>

    </div>
  )
}

export default DoctorDashboard