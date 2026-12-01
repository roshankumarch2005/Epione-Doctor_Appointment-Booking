import React, { useContext } from 'react'
import { assets } from '../assets/assets'
import { NavLink } from 'react-router-dom'
import { DoctorContext } from '../context/DoctorContext'
import { AdminContext } from '../context/AdminContext'

const Sidebar = () => {
  const { dToken } = useContext(DoctorContext)
  const { aToken } = useContext(AdminContext)

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 py-3 px-4 md:px-7 md:min-w-64 cursor-pointer text-sm font-medium transition ${
      isActive
        ? 'bg-[#EBF4F1] border-r-4 border-[#0D5C54] text-[#0D5C54]'
        : 'text-[#526360] hover:bg-[#F2F5F4] hover:text-[#111C1A]'
    }`

  return (
    <aside className='min-h-screen bg-white border-r border-[#DCE4E0]'>
      {aToken && (
        <ul className='mt-4'>
          <NavLink to='/admin-dashboard' className={linkClass}>
            <img className='w-4.5' src={assets.home_icon} alt='' />
            <p className='hidden md:block'>Dashboard</p>
          </NavLink>
          <NavLink to='/all-appointments' className={linkClass}>
            <img className='w-4.5' src={assets.appointment_icon} alt='' />
            <p className='hidden md:block'>Appointments</p>
          </NavLink>
          <NavLink to='/add-doctor' className={linkClass}>
            <img className='w-4.5' src={assets.add_icon} alt='' />
            <p className='hidden md:block'>Add Doctor</p>
          </NavLink>
          <NavLink to='/doctor-list' className={linkClass}>
            <img className='w-4.5' src={assets.people_icon} alt='' />
            <p className='hidden md:block'>Doctors List</p>
          </NavLink>
        </ul>
      )}

      {dToken && (
        <ul className='mt-4'>
          <NavLink to='/doctor-dashboard' className={linkClass}>
            <img className='w-4.5' src={assets.home_icon} alt='' />
            <p className='hidden md:block'>Dashboard</p>
          </NavLink>
          <NavLink to='/doctor-appointments' className={linkClass}>
            <img className='w-4.5' src={assets.appointment_icon} alt='' />
            <p className='hidden md:block'>Appointments</p>
          </NavLink>
          <NavLink to='/doctor-profile' className={linkClass}>
            <img className='w-4.5' src={assets.people_icon} alt='' />
            <p className='hidden md:block'>Profile</p>
          </NavLink>
        </ul>
      )}
    </aside>
  )
}

export default Sidebar
