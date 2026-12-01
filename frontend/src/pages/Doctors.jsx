import React, { useContext, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AppContext } from '../context/AppContext'
import { specialityData } from '../assets/assets'
import DoctorCard from '../components/DoctorCard'

const Doctors = () => {
  const { speciality } = useParams()
  const [showFilter, setShowFilter] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [onlyAvailable, setOnlyAvailable] = useState(false)
  const navigate = useNavigate()

  const { doctors, currencySymbol } = useContext(AppContext)

  const filteredDoctors = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return doctors.filter((doc) => {
      const matchesSpeciality = !speciality || doc.speciality === speciality
      const matchesAvailability = !onlyAvailable || doc.available
      const matchesQuery =
        !query ||
        doc.name?.toLowerCase().includes(query) ||
        doc.speciality?.toLowerCase().includes(query) ||
        doc.degree?.toLowerCase().includes(query)
      return matchesSpeciality && matchesAvailability && matchesQuery
    })
  }, [doctors, speciality, onlyAvailable, searchQuery])

  return (
    <div className='py-8'>
      <div className='flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#DCE4E0] pb-6'>
        <div>
          <p className='font-mono-label text-[11px] uppercase tracking-wider text-[#0D5C54]'>
            Clinician Directory
          </p>
          <h1 className='font-serif-display mt-1 text-3xl text-[#111C1A]'>
            {speciality ? speciality : 'All Specialists'}
          </h1>
        </div>

        <div className='flex flex-wrap items-center gap-3'>
          <input
            type='text'
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder='Search doctor, degree...'
            className='w-full sm:w-64 rounded-md border border-[#CBD6D1] bg-white px-3.5 py-2 text-sm text-[#111C1A] outline-none focus:border-[#0D5C54]'
          />
          <label className='flex items-center gap-2 rounded-md border border-[#DCE4E0] bg-white px-3 py-2 text-xs font-medium text-[#3B4C48] cursor-pointer'>
            <input
              type='checkbox'
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className='accent-[#0D5C54]'
            />
            Available only
          </label>
        </div>
      </div>

      <div className='mt-6 flex flex-col sm:flex-row items-start gap-6'>
        <button
          type='button'
          onClick={() => setShowFilter(!showFilter)}
          className={`rounded-md border px-4 py-1.5 text-sm font-medium sm:hidden ${
            showFilter
              ? 'border-[#0D5C54] bg-[#0D5C54] text-white'
              : 'border-[#DCE4E0] bg-white text-[#111C1A]'
          }`}
        >
          {showFilter ? 'Hide Departments' : 'Filter by Department'}
        </button>

        <aside
          className={`w-full sm:w-56 shrink-0 flex-col gap-1.5 text-sm ${
            showFilter ? 'flex' : 'hidden sm:flex'
          }`}
        >
          <button
            type='button'
            onClick={() => navigate('/doctors')}
            className={`w-full rounded-md border px-3.5 py-2 text-left font-medium transition ${
              !speciality
                ? 'border-[#0D5C54] bg-[#EBF4F1] text-[#0D5C54]'
                : 'border-[#DCE4E0] bg-white text-[#526360] hover:border-[#0D5C54]'
            }`}
          >
            All Departments
          </button>
          {specialityData.map((item) => (
            <button
              type='button'
              key={item.speciality}
              onClick={() =>
                speciality === item.speciality
                  ? navigate('/doctors')
                  : navigate(`/doctors/${item.speciality}`)
              }
              className={`w-full rounded-md border px-3.5 py-2 text-left font-medium transition ${
                speciality === item.speciality
                  ? 'border-[#0D5C54] bg-[#EBF4F1] text-[#0D5C54]'
                  : 'border-[#DCE4E0] bg-white text-[#526360] hover:border-[#0D5C54]'
              }`}
            >
              {item.speciality}
            </button>
          ))}
        </aside>

        <div className='flex-1 w-full'>
          {filteredDoctors.length === 0 ? (
            <div className='rounded-lg border border-dashed border-[#C7D3CE] bg-white p-10 text-center text-sm text-[#526360]'>
              No doctors match your active filters.
            </div>
          ) : (
            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5'>
              {filteredDoctors.map((item) => (
                <DoctorCard
                  key={item._id}
                  doctor={item}
                  currencySymbol={currencySymbol}
                  showDegree
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Doctors
