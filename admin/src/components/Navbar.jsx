import React, { useContext } from 'react'
import { assets } from '../assets/assets'
import { DoctorContext } from '../context/DoctorContext'
import { AdminContext } from '../context/AdminContext'
import { useNavigate, useLocation } from 'react-router-dom'

const Navbar = () => {
  const { dToken, setDToken } = useContext(DoctorContext)
  const { aToken, setAToken } = useContext(AdminContext)
  const navigate = useNavigate()
  const location = useLocation()

  const logout = () => {
    navigate('/')
    dToken && setDToken('')
    dToken && localStorage.removeItem('dToken')
    aToken && setAToken('')
    aToken && localStorage.removeItem('aToken')
  }

  const goToUserPanel = () => {
    window.location.href = import.meta.env.VITE_FRONTEND_URL || 'http://localhost:5173'
  }

  const isOnDashboard =
    location.pathname === '/admin-dashboard' ||
    location.pathname === '/doctor-dashboard'

  return (
    <header className='flex justify-between items-center px-4 sm:px-8 py-3 border-b border-[#DCE4E0] bg-white'>
      <div className='flex items-center gap-3 text-xs'>
        <img
          onClick={() => navigate('/')}
          className='h-8 cursor-pointer'
          src={assets.admin_logo}
          alt='Epione Clinical Console'
        />

        <span className='border border-[#CFE0DA] bg-[#EBF4F1] text-[#0D5C54] font-semibold px-2.5 py-0.5 rounded'>
          {aToken ? 'Admin' : 'Doctor'}
        </span>

        {isOnDashboard && (
          <button
            type='button'
            onClick={goToUserPanel}
            className='ml-1 text-[#0D5C54] border border-[#CFE0DA] bg-white hover:bg-[#EBF4F1] px-3 py-1.5 rounded-md text-xs font-medium transition'
          >
            Patient Portal
          </button>
        )}
      </div>

      <button
        type='button'
        onClick={logout}
        className='bg-[#0D5C54] hover:bg-[#09413B] text-white text-xs font-medium px-5 py-2 rounded-md transition'
      >
        Sign out
      </button>
    </header>
  )
}

export default Navbar
