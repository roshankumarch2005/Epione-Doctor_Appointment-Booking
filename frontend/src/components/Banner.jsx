import React from 'react'
import { useNavigate } from 'react-router-dom'

const Banner = () => {
  const navigate = useNavigate()

  return (
    <section className='my-14 rounded-xl bg-[#0D5C54] px-6 py-10 text-white sm:px-10 md:py-12'>
      <div className='flex flex-col justify-between gap-8 md:flex-row md:items-center'>
        <div className='max-w-xl'>
          <p className='font-mono-label text-xs uppercase tracking-wider text-[#A7D7CE]'>
            Patient Portal
          </p>
          <h2 className='font-serif-display mt-2 text-2xl sm:text-4xl leading-tight'>
            Create your patient profile and manage upcoming visits in one place.
          </h2>
          <p className='mt-3 text-sm text-[#D1EAE4]'>
            Reschedule or cancel slots in real time, settle fees online via
            Razorpay, and keep your contact details updated for clinicians.
          </p>
        </div>

        <div className='flex shrink-0 flex-wrap gap-3'>
          <button
            type='button'
            onClick={() => {
              navigate('/login')
              window.scrollTo(0, 0)
            }}
            className='rounded-md bg-white px-6 py-3 text-sm font-semibold text-[#0D5C54] transition hover:bg-[#EBF4F1]'
          >
            Create account
          </button>
          <button
            type='button'
            onClick={() => {
              navigate('/care-guide')
              window.scrollTo(0, 0)
            }}
            className='rounded-md border border-[#3C837B] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#09413B]'
          >
            Daily Care Guide
          </button>
        </div>
      </div>
    </section>
  )
}

export default Banner
