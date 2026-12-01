import React from 'react'
import { specialityData } from '../assets/assets'
import { Link } from 'react-router-dom'

const SpecialityMenu = () => {
  return (
    <section id='speciality' className='py-14'>
      <div className='flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#DCE4E0] pb-5'>
        <div>
          <p className='font-mono-label text-[11px] uppercase tracking-wider text-[#0D5C54]'>
            Departments
          </p>
          <h2 className='font-serif-display mt-1 text-2xl sm:text-3xl text-[#111C1A]'>
            Find care by specialty
          </h2>
        </div>
        <p className='text-sm text-[#526360] max-w-md'>
          Select a clinical department to filter available consultants and inspect
          open appointment windows.
        </p>
      </div>

      <div className='mt-7 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4'>
        {specialityData.map((item) => (
          <Link
            to={`/doctors/${item.speciality}`}
            onClick={() => window.scrollTo(0, 0)}
            key={item.speciality}
            className='group flex flex-col justify-between rounded-lg border border-[#DCE4E0] bg-white p-4 transition hover:border-[#0D5C54]'
          >
            <div className='flex h-12 w-12 items-center justify-center rounded-md bg-[#EBF4F1] p-2.5'>
              <img
                className='h-full w-full object-contain'
                src={item.image}
                alt={item.speciality}
              />
            </div>
            <div className='mt-4'>
              <p className='text-sm font-semibold text-[#111C1A] group-hover:text-[#0D5C54]'>
                {item.speciality}
              </p>
              <p className='mt-1 text-xs text-[#647572] line-clamp-2'>
                {item.subtitle}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}

export default SpecialityMenu
