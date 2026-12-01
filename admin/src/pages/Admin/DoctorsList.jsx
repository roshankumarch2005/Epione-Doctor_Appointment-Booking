import React, { useContext, useEffect } from 'react'
import { AdminContext } from '../../context/AdminContext'

const DoctorsList = () => {

  const { doctors , aToken , getAllDoctors, changeAvailability} = useContext(AdminContext)

  useEffect(() => {
    if (aToken) {
        getAllDoctors()
    }
}, [aToken, getAllDoctors])

  return (
    <div className='m-5 max-h-[90vh] overflow-y-scroll'>
      <h1 className='text-lg font-medium'>All Doctors</h1>
      <div className='w-full flex flex-wrap gap-4 pt-5 gap-y-6'>
        {doctors.map((item, index) => (
          <div className='border border-[#DCE4E0] bg-white rounded-lg max-w-56 overflow-hidden cursor-pointer group hover:border-[#0D5C54] transition' key={item._id || index}>
            <img className='bg-[#EBF4F1] w-full aspect-[4/3] object-cover object-top' src={item.image} alt={item.name} />
            <div className='p-4'>
              <p className='text-[#111C1A] text-base font-semibold'>{item.name}</p>
              <p className='text-[#526360] text-xs mt-0.5'>{item.speciality}</p>
              <div className='mt-3 flex items-center gap-2 text-xs text-[#3B4C48]'>
                <input className='accent-[#0D5C54]' onChange={()=>changeAvailability(item._id)} type="checkbox" checked={item.available} />
                <p>Available</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default DoctorsList