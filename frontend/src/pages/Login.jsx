import React, { useContext, useEffect, useState } from 'react'
import { AppContext } from '../context/AppContext'
import axios from 'axios'
import { toast } from 'react-toastify'
import { useNavigate, useSearchParams } from 'react-router-dom'

const Login = () => {
  const { backendUrl, token, setToken } = useContext(AppContext)
  const [searchParams] = useSearchParams()
  const [state, setState] = useState('Sign Up')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const navigate = useNavigate()

  const onSubmitHandler = async (event) => {
    event.preventDefault()
    try {
      if (state === 'Sign Up') {
        const { data } = await axios.post(backendUrl + '/api/user/register', {
          name,
          email,
          password,
        })
        if (data.success) {
          localStorage.setItem('token', data.token)
          setToken(data.token)
        } else {
          toast.error(data.message)
        }
      } else {
        const { data } = await axios.post(backendUrl + '/api/user/login', {
          email,
          password,
        })
        if (data.success) {
          localStorage.setItem('token', data.token)
          setToken(data.token)
        } else {
          toast.error(data.message)
        }
      }
    } catch (error) {
      toast.error(error.message)
    }
  }

  useEffect(() => {
    if (token) {
      const nextPath = searchParams.get('redirect')
      navigate(nextPath && nextPath.startsWith('/') ? nextPath : '/')
    }
  }, [token, navigate, searchParams])

  return (
    <div className='min-h-[75vh] flex items-center justify-center py-10'>
      <form
        onSubmit={onSubmitHandler}
        className='w-full max-w-md rounded-lg border border-[#DCE4E0] bg-white p-8 text-sm text-[#526360]'
      >
        <p className='font-mono-label text-[11px] uppercase tracking-wider text-[#0D5C54]'>
          Patient Access
        </p>
        <h1 className='font-serif-display mt-1 text-2xl text-[#111C1A]'>
          {state === 'Sign Up' ? 'Create your account' : 'Sign in to Epione'}
        </h1>
        <p className='mt-1 text-xs text-[#647572]'>
          {state === 'Sign Up'
            ? 'Register to book and manage doctor consultations.'
            : 'Access your upcoming appointments and receipts.'}
        </p>

        <div className='mt-6 space-y-4'>
          {state === 'Sign Up' && (
            <div>
              <label className='block text-xs font-medium text-[#3B4C48]'>
                Full Name
              </label>
              <input
                onChange={(e) => setName(e.target.value)}
                value={name}
                className='mt-1 w-full rounded-md border border-[#CBD6D1] bg-[#F8FAF9] px-3 py-2 text-[#111C1A] outline-none focus:border-[#0D5C54] focus:bg-white'
                type='text'
                required
              />
            </div>
          )}

          <div>
            <label className='block text-xs font-medium text-[#3B4C48]'>
              Email Address
            </label>
            <input
              onChange={(e) => setEmail(e.target.value)}
              value={email}
              className='mt-1 w-full rounded-md border border-[#CBD6D1] bg-[#F8FAF9] px-3 py-2 text-[#111C1A] outline-none focus:border-[#0D5C54] focus:bg-white'
              type='email'
              required
            />
          </div>

          <div>
            <label className='block text-xs font-medium text-[#3B4C48]'>
              Password
            </label>
            <input
              onChange={(e) => setPassword(e.target.value)}
              value={password}
              className='mt-1 w-full rounded-md border border-[#CBD6D1] bg-[#F8FAF9] px-3 py-2 text-[#111C1A] outline-none focus:border-[#0D5C54] focus:bg-white'
              type='password'
              required
            />
          </div>
        </div>

        <button
          type='submit'
          className='mt-6 w-full rounded-md bg-[#0D5C54] py-2.5 text-sm font-medium text-white transition hover:bg-[#09413B]'
        >
          {state === 'Sign Up' ? 'Create account' : 'Sign in'}
        </button>

        <p className='mt-5 text-center text-xs'>
          {state === 'Sign Up' ? (
            <>
              Already have an account?{' '}
              <button
                type='button'
                onClick={() => setState('Login')}
                className='font-semibold text-[#0D5C54] underline'
              >
                Sign in
              </button>
            </>
          ) : (
            <>
              New to Epione?{' '}
              <button
                type='button'
                onClick={() => setState('Sign Up')}
                className='font-semibold text-[#0D5C54] underline'
              >
                Create an account
              </button>
            </>
          )}
        </p>
      </form>
    </div>
  )
}

export default Login
