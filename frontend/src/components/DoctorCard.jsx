import React from 'react'
import { useNavigate } from 'react-router-dom'

const DoctorCard = ({ doctor, currencySymbol, showDegree = false }) => {
  const navigate = useNavigate()

  return (
    <div
      onClick={() => {
        navigate(`/appointment/${doctor._id}`)
        window.scrollTo(0, 0)
      }}
      className='group cursor-pointer overflow-hidden rounded-lg border border-[#DCE4E0] bg-white transition hover:border-[#0D5C54]'
    >
      <div className='aspect-[4/3] overflow-hidden bg-[#EBF4F1]'>
        <img
          className='h-full w-full object-cover object-top transition duration-300 group-hover:scale-[1.02]'
          src={doctor.image}
          alt={doctor.name}
        />
      </div>
      <div className='p-4'>
        <div className='flex items-center justify-between gap-2'>
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-medium ${
              doctor.available ? 'text-[#0D5C54]' : 'text-[#6E7F7C]'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                doctor.available ? 'bg-[#0D5C54]' : 'bg-[#94A3A0]'
              }`}
            />
            {doctor.available ? 'Available' : 'Unavailable'}
          </span>
          {doctor.fees !== undefined && (
            <span className='font-mono-label text-xs text-[#526360]'>
              {currencySymbol}
              {doctor.fees}
            </span>
          )}
        </div>

        <p className='mt-2 text-base font-semibold text-[#111C1A]'>
          {doctor.name}
        </p>
        <p className='text-xs text-[#526360]'>
          {doctor.speciality}
          {showDegree && doctor.degree
            ? ` · ${doctor.degree}`
            : !showDegree && doctor.experience
            ? ` · ${doctor.experience}`
            : ''}
        </p>

        <div className='mt-4 border-t border-[#EEF2F0] pt-3 text-xs font-semibold text-[#0D5C54]'>
          Book consultation →
        </div>
      </div>
    </div>
  )
}

export default DoctorCard
