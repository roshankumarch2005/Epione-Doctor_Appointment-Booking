import React from 'react'
import { assets } from '../assets/assets'

const About = () => {
  return (
    <div className='py-10'>
      <div className='border-b border-[#DCE4E0] pb-5'>
        <p className='font-mono-label text-[11px] uppercase tracking-wider text-[#0D5C54]'>
          About Epione Health
        </p>
        <h1 className='font-serif-display mt-1 text-3xl sm:text-4xl text-[#111C1A]'>
          Built for predictable, unhurried clinical visits.
        </h1>
      </div>

      <div className='my-10 grid md:grid-cols-12 gap-10 items-center'>
        <div className='md:col-span-5 overflow-hidden rounded-lg border border-[#DCE4E0] bg-white'>
          <img
            className='w-full aspect-[4/3] object-cover'
            src={assets.about_clinic}
            alt='Doctor and patient consultation at Epione Health'
          />
        </div>
        <div className='md:col-span-7 flex flex-col gap-5 text-sm sm:text-base leading-relaxed text-[#455653]'>
          <p>
            Epione Health connects patients and outpatient specialists without
            phone queues or double-booked appointment desks. Every slot on the
            calendar reflects real-time availability synced between our patient
            portal and clinician console.
          </p>
          <p>
            Patients can filter verified consultants by specialty, reserve a
            30-minute window atomically, and settle consultation fees via
            Razorpay or at the clinic front desk.
          </p>
          <div className='rounded-lg border border-[#CFE0DA] bg-[#EBF4F1] p-5'>
            <p className='text-sm font-semibold text-[#0D5C54]'>Our Focus</p>
            <p className='mt-1 text-sm text-[#354643]'>
              Give clinicians clean visibility into daily schedules and earnings
              while giving patients reliable access to timely consultations.
            </p>
          </div>
        </div>
      </div>

      <div className='mt-12'>
        <h2 className='font-serif-display text-2xl text-[#111C1A] mb-5'>
          Core Principles
        </h2>
        <div className='grid md:grid-cols-3 gap-5'>
          {[
            [
              'Direct Slot Sync',
              'Atomic database slot locking prevents overlapping bookings when multiple patients reserve simultaneously.',
            ],
            [
              'Role-Separated Access',
              'Dedicated workflows for patients, attending physicians, and clinic administrators.',
            ],
            [
              'Flexible Settlement',
              'Supports both instant Razorpay online checkout and in-person clinic payment.',
            ],
          ].map(([title, body]) => (
            <div
              key={title}
              className='rounded-lg border border-[#DCE4E0] bg-white p-6'
            >
              <h3 className='text-sm font-semibold text-[#0D5C54]'>{title}</h3>
              <p className='mt-2 text-sm leading-relaxed text-[#526360]'>
                {body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default About
