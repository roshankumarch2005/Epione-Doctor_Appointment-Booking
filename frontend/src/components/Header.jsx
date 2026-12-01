import React from 'react'
import { useNavigate } from 'react-router-dom'
import { assets } from '../assets/assets'

const Header = () => {
  const navigate = useNavigate()

  return (
    <section className='mt-6 rounded-xl border border-[#CFE0DA] bg-[#EBF4F1] overflow-hidden'>
      <div className='grid md:grid-cols-12 items-center gap-8 p-6 sm:p-10 lg:p-12'>
        {/* Left editorial block */}
        <div className='md:col-span-7 flex flex-col items-start'>
          <span className='font-mono-label inline-flex items-center gap-2 rounded border border-[#BDD3CB] bg-white px-2.5 py-1 text-[11px] font-medium text-[#0D5C54]'>
            <span className='h-1.5 w-1.5 rounded-full bg-[#0D5C54]' />
            OUTPATIENT SCHEDULING · VERIFIED CLINICIANS
          </span>

          <h1 className='font-serif-display mt-5 text-3xl sm:text-4xl lg:text-[46px] leading-[1.1] text-[#111C1A]'>
            Thoughtful doctor scheduling, without the waiting room friction.
          </h1>

          <p className='mt-4 max-w-lg text-sm sm:text-base leading-relaxed text-[#455653]'>
            Browse specialists across six medical departments, inspect live
            30-minute consultation slots, and complete bookings with Razorpay or
            in-clinic settlement.
          </p>

          <div className='mt-7 flex flex-wrap gap-3'>
            <a
              href='#speciality'
              className='inline-flex items-center gap-2 rounded-md bg-[#0D5C54] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#09413B]'
            >
              Browse specialties
            </a>
            <button
              type='button'
              onClick={() => navigate('/doctors')}
              className='inline-flex items-center gap-2 rounded-md border border-[#B8CDC5] bg-white px-5 py-2.5 text-sm font-medium text-[#111C1A] transition hover:border-[#0D5C54]'
            >
              View all doctors
            </button>
          </div>

          <div className='mt-8 grid grid-cols-3 gap-5 border-t border-[#CFE0DA] pt-5 w-full max-w-md'>
            <div>
              <p className='text-lg font-semibold text-[#111C1A]'>6</p>
              <p className='text-xs text-[#526360]'>Specialties</p>
            </div>
            <div>
              <p className='text-lg font-semibold text-[#111C1A]'>30 min</p>
              <p className='text-xs text-[#526360]'>Atomic slots</p>
            </div>
            <div>
              <p className='text-lg font-semibold text-[#111C1A]'>3 Roles</p>
              <p className='text-xs text-[#526360]'>Patient · Doc · Admin</p>
            </div>
          </div>
        </div>

        {/* Right clinical photography */}
        <div className='md:col-span-5'>
          <div className='overflow-hidden rounded-lg border border-[#C3D7D0] bg-white shadow-sm'>
            <img
              className='w-full aspect-[4/3] object-cover'
              src={assets.hero_clinic}
              alt='Epione Health clinical team'
            />
          </div>
        </div>
      </div>
    </section>
  )
}

export default Header
