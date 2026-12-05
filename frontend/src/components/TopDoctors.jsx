import React, { useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppContext } from '../context/AppContext'
import DoctorCard from './DoctorCard'

const TopDoctors = () => {
  const navigate = useNavigate()
  const { doctors, currencySymbol } = useContext(AppContext)

  return (
    <section className='py-10'>
      <div className='flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#DCE4E0] pb-5'>
        <div>
          <p className='font-mono-label text-[11px] uppercase tracking-wider text-[#0D5C54]'>
            Medical Directory
          </p>
          <h2 className='font-serif-display mt-1 text-2xl sm:text-3xl text-[#111C1A]'>
            Available specialists
          </h2>
        </div>
        <button
          type='button'
          onClick={() => {
            navigate('/doctors')
            window.scrollTo(0, 0)
          }}
          className='self-start sm:self-auto rounded-md border border-[#DCE4E0] bg-white px-4 py-2 text-xs font-semibold text-[#111C1A] transition hover:border-[#0D5C54] hover:text-[#0D5C54]'
        >
          Browse full directory →
        </button>
      </div>

      {doctors.length === 0 ? (
        <div className='mt-6 rounded-lg border border-dashed border-[#C7D3CE] bg-white p-8 text-center text-sm text-[#526360]'>
          Loading doctor directory from backend. Make sure the Epione API server
          is running if this persists.
        </div>
      ) : (
        <div className='mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5'>
          {doctors.slice(0, 8).map((item) => (
            <DoctorCard
              key={item._id}
              doctor={item}
              currencySymbol={currencySymbol}
            />
          ))}
        </div>
      )}
    </section>
  )
}

export default TopDoctors
