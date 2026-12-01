import React, { useContext, useEffect, useState } from 'react'
import { AppContext } from '../context/AppContext'
import DoctorCard from './DoctorCard'

const RelatedDoctors = ({ speciality, docId }) => {
  const { doctors, currencySymbol } = useContext(AppContext)
  const [relDoc, setRelDoc] = useState([])

  useEffect(() => {
    if (doctors.length > 0 && speciality) {
      const doctorsData = doctors.filter(
        (doc) => doc.speciality === speciality && doc._id !== docId
      )
      setRelDoc(doctorsData)
    }
  }, [doctors, speciality, docId])

  if (relDoc.length === 0) return null

  return (
    <section className='mt-14'>
      <div className='border-b border-[#DCE4E0] pb-4'>
        <p className='font-mono-label text-[11px] uppercase tracking-wider text-[#0D5C54]'>
          Same Department
        </p>
        <h2 className='font-serif-display mt-1 text-2xl text-[#111C1A]'>
          Related Specialists
        </h2>
      </div>

      <div className='mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5'>
        {relDoc.slice(0, 4).map((item) => (
          <DoctorCard
            key={item._id}
            doctor={item}
            currencySymbol={currencySymbol}
          />
        ))}
      </div>
    </section>
  )
}

export default RelatedDoctors
