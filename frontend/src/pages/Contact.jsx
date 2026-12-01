import React from 'react'
import { assets } from '../assets/assets'

const Contact = () => {
  return (
    <div className='py-10'>
      <div className='border-b border-[#DCE4E0] pb-5'>
        <p className='font-mono-label text-[11px] uppercase tracking-wider text-[#0D5C54]'>
          Contact &amp; Clinics
        </p>
        <h1 className='font-serif-display mt-1 text-3xl sm:text-4xl text-[#111C1A]'>
          Reach our patient coordination desk.
        </h1>
      </div>

      <div className='my-10 grid md:grid-cols-12 gap-10 items-center'>
        <div className='md:col-span-6 overflow-hidden rounded-lg border border-[#DCE4E0] bg-white'>
          <img
            className='w-full aspect-[4/3] object-cover'
            src={assets.contact_clinic}
            alt='Epione Health reception desk'
          />
        </div>

        <div className='md:col-span-6 flex flex-col gap-6 rounded-lg border border-[#DCE4E0] bg-white p-8 text-sm text-[#526360]'>
          <div>
            <p className='font-mono-label text-xs uppercase tracking-wider text-[#0D5C54]'>
              Primary Clinic Office
            </p>
            <p className='mt-2 text-base font-medium text-[#111C1A]'>
              Epione Health Technologies
            </p>
            <p className='mt-1'>Tirupati, Andhra Pradesh, India</p>
          </div>

          <div className='border-t border-[#EEF2F0] pt-5'>
            <p className='font-mono-label text-xs uppercase tracking-wider text-[#0D5C54]'>
              Direct Support
            </p>
            <p className='mt-2'>Phone: +91-90000-90000</p>
            <p className='mt-1'>Email: customersupport@epione.in</p>
          </div>

          <div className='border-t border-[#EEF2F0] pt-5'>
            <p className='font-mono-label text-xs uppercase tracking-wider text-[#0D5C54]'>
              Clinic Hours
            </p>
            <p className='mt-2'>Monday – Sunday · 10:00 AM to 9:00 PM IST</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Contact
