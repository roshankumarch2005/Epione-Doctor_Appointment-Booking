import React, { useContext, useState } from 'react'
import { assets } from '../assets/assets'
import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import { AppContext } from '../context/AppContext'

const Navbar = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const [showMenu, setShowMenu] = useState(false)
  const { token, setToken, userData } = useContext(AppContext)

  const logout = () => {
    localStorage.removeItem('token')
    setToken(false)
    navigate('/login')
  }

  const navLinkClass = ({ isActive }) =>
    `pb-1 text-sm font-medium transition-colors ${
      isActive
        ? 'text-[#0D5C54] border-b-2 border-[#0D5C54]'
        : 'text-[#526360] hover:text-[#111C1A]'
    }`

  return (
    <header className='sticky top-0 z-30 border-b border-[#DCE4E0] bg-white/95 backdrop-blur-sm'>
      <div className='max-w-6xl mx-auto px-4 sm:px-8 py-3.5 flex items-center justify-between'>
        <img
          onClick={() => navigate('/')}
          src={assets.logo}
          alt='Epione Health logo'
          className='h-8 cursor-pointer'
        />

        <ul className='hidden md:flex items-center gap-7'>
          <li>
            <NavLink to='/' className={navLinkClass}>
              Home
            </NavLink>
          </li>
          <li>
            <NavLink to='/doctors' className={navLinkClass}>
              Find Doctors
            </NavLink>
          </li>
          <li>
            <NavLink to='/triage' className={navLinkClass}>
              Symptom Triage
            </NavLink>
          </li>
          <li>
            <NavLink to='/care-guide' className={navLinkClass}>
              Care Guide
            </NavLink>
          </li>
          <li>
            <NavLink to='/about' className={navLinkClass}>
              About
            </NavLink>
          </li>
          <li>
            <NavLink to='/contact' className={navLinkClass}>
              Contact
            </NavLink>
          </li>
        </ul>

        <div className='flex items-center gap-3'>
          {location.pathname === '/' && (
            <button
              type='button'
              onClick={() =>
                window.open(
                  import.meta.env.VITE_ADMIN_URL || 'http://localhost:5174',
                  '_blank',
                  'noopener,noreferrer'
                )
              }
              className='hidden md:inline-flex items-center rounded-md border border-[#CFE0DA] bg-[#EBF4F1] px-3.5 py-2 text-xs font-semibold text-[#0D5C54] transition hover:bg-[#DCECE6]'
            >
              Clinician Portal
            </button>
          )}

          {token && userData ? (
            <div className='flex items-center gap-2 cursor-pointer group relative'>
              <img
                className='w-9 h-9 rounded-md object-cover border border-[#DCE4E0]'
                src={userData.image || assets.profile_pic}
                alt={userData.name || 'Patient profile'}
              />
              <img className='w-2.5' src={assets.dropdown_icon} alt='Menu' />
              <div className='absolute top-0 right-0 pt-11 text-sm font-medium text-[#3B4C48] z-20 hidden group-hover:block'>
                <div className='min-w-48 bg-white border border-[#DCE4E0] rounded-md shadow-md flex flex-col py-1.5'>
                  <button
                    type='button'
                    onClick={() => navigate('/my-profile')}
                    className='px-4 py-2 text-left hover:bg-[#F2F6F4] hover:text-[#111C1A]'
                  >
                    My Profile
                  </button>
                  <button
                    type='button'
                    onClick={() => navigate('/my-appointments')}
                    className='px-4 py-2 text-left hover:bg-[#F2F6F4] hover:text-[#111C1A]'
                  >
                    My Appointments
                  </button>
                  <div className='my-1 border-t border-[#EBF0ED]' />
                  <button
                    type='button'
                    onClick={logout}
                    className='px-4 py-2 text-left text-red-700 hover:bg-red-50'
                  >
                    Sign out
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <button
              type='button'
              onClick={() => navigate('/login')}
              className='hidden md:inline-flex items-center rounded-md bg-[#0D5C54] px-5 py-2 text-sm font-medium text-white transition hover:bg-[#09413B]'
            >
              Sign in
            </button>
          )}

          <img
            onClick={() => setShowMenu(true)}
            className='w-6 md:hidden cursor-pointer'
            src={assets.menu_icon}
            alt='Open navigation'
          />
        </div>
      </div>

      {/* Mobile Drawer */}
      <div
        className={`md:hidden ${
          showMenu ? 'fixed inset-0' : 'hidden'
        } z-40 bg-white flex flex-col`}
      >
        <div className='flex items-center justify-between px-5 py-4 border-b border-[#DCE4E0]'>
          <img src={assets.logo} className='h-8' alt='Epione Health' />
          <img
            onClick={() => setShowMenu(false)}
            src={assets.cross_icon}
            className='w-6 cursor-pointer'
            alt='Close navigation'
          />
        </div>
        <ul className='flex flex-col gap-2 px-5 py-6 text-base font-medium'>
          <NavLink onClick={() => setShowMenu(false)} to='/'>
            <p className='px-3 py-2 rounded-md hover:bg-[#EBF4F1]'>Home</p>
          </NavLink>
          <NavLink onClick={() => setShowMenu(false)} to='/doctors'>
            <p className='px-3 py-2 rounded-md hover:bg-[#EBF4F1]'>Find Doctors</p>
          </NavLink>
          <NavLink onClick={() => setShowMenu(false)} to='/triage'>
            <p className='px-3 py-2 rounded-md hover:bg-[#EBF4F1]'>Symptom Triage</p>
          </NavLink>
          <NavLink onClick={() => setShowMenu(false)} to='/care-guide'>
            <p className='px-3 py-2 rounded-md hover:bg-[#EBF4F1]'>Care Guide</p>
          </NavLink>
          <NavLink onClick={() => setShowMenu(false)} to='/about'>
            <p className='px-3 py-2 rounded-md hover:bg-[#EBF4F1]'>About</p>
          </NavLink>
          <NavLink onClick={() => setShowMenu(false)} to='/contact'>
            <p className='px-3 py-2 rounded-md hover:bg-[#EBF4F1]'>Contact</p>
          </NavLink>
          {!token && (
            <NavLink onClick={() => setShowMenu(false)} to='/login'>
              <p className='mt-2 px-4 py-2.5 rounded-md bg-[#0D5C54] text-white text-center'>
                Sign in / Register
              </p>
            </NavLink>
          )}
        </ul>
      </div>
    </header>
  )
}

export default Navbar
