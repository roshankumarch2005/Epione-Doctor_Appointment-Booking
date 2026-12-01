import axios from 'axios'
import React, { useContext, useState } from 'react'
import { DoctorContext } from '../context/DoctorContext'
import { AdminContext } from '../context/AdminContext'
import { toast } from 'react-toastify'
import { assets } from '../assets/assets'

const Login = () => {
  const [state, setState] = useState('Admin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const backendUrl = import.meta.env.VITE_BACKEND_URL

  const { setDToken } = useContext(DoctorContext)
  const { setAToken } = useContext(AdminContext)

  const onSubmitHandler = async (event) => {
    event.preventDefault()

    try {
      if (state === 'Admin') {
        const { data } = await axios.post(backendUrl + '/api/admin/login', {
          email,
          password,
        })
        if (data.success) {
          setAToken(data.token)
          localStorage.setItem('aToken', data.token)
        } else {
          toast.error(data.message)
        }
      } else {
        const { data } = await axios.post(backendUrl + '/api/doctor/login', {
          email,
          password,
        })
        if (data.success) {
          setDToken(data.token)
          localStorage.setItem('dToken', data.token)
        } else {
          toast.error(data.message)
        }
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message)
    }
  }

  return (
    <form
      onSubmit={onSubmitHandler}
      className='min-h-screen flex items-center justify-center bg-[#F6F8F7] px-4'
    >
      <div className='flex flex-col gap-4 w-full max-w-md p-8 border border-[#DCE4E0] rounded-lg bg-white text-[#526360] text-sm'>
        <img className='h-7 self-start' src={assets.admin_logo} alt='Epione Console' />
        <p className='text-2xl font-semibold text-[#111C1A]'>
          <span className='text-[#0D5C54]'>{state}</span> Sign In
        </p>
        <div className='w-full'>
          <label className='block text-xs font-medium text-[#3B4C48]'>Email</label>
          <input
            onChange={(e) => setEmail(e.target.value)}
            value={email}
            className='border border-[#CBD6D1] bg-[#F8FAF9] rounded-md w-full px-3 py-2 mt-1 text-[#111C1A] outline-none focus:border-[#0D5C54] focus:bg-white'
            type='email'
            required
          />
        </div>
        <div className='w-full'>
          <label className='block text-xs font-medium text-[#3B4C48]'>Password</label>
          <input
            onChange={(e) => setPassword(e.target.value)}
            value={password}
            className='border border-[#CBD6D1] bg-[#F8FAF9] rounded-md w-full px-3 py-2 mt-1 text-[#111C1A] outline-none focus:border-[#0D5C54] focus:bg-white'
            type='password'
            required
          />
        </div>
        <button className='bg-[#0D5C54] hover:bg-[#09413B] text-white w-full py-2.5 rounded-md text-sm font-medium transition'>
          Sign in
        </button>
        <p className='text-xs'>
          {state === 'Admin' ? (
            <>
              Doctor Portal?{' '}
              <span
                onClick={() => setState('Doctor')}
                className='text-[#0D5C54] font-semibold underline cursor-pointer'
              >
                Switch to Doctor Sign In
              </span>
            </>
          ) : (
            <>
              Admin Console?{' '}
              <span
                onClick={() => setState('Admin')}
                className='text-[#0D5C54] font-semibold underline cursor-pointer'
              >
                Switch to Admin Sign In
              </span>
            </>
          )}
        </p>
      </div>
    </form>
  )
}

export default Login
