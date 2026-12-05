import React, { useContext, useEffect, useState } from 'react'
import { AdminContext } from '../../context/AdminContext'

const DoctorsList = () => {
  const {
    doctors,
    aToken,
    getAllDoctors,
    changeAvailability,
    resetDoctorPassword,
  } = useContext(AdminContext)

  const [resetTarget, setResetTarget] = useState(null)
  const [newPassword, setNewPassword] = useState('')

  useEffect(() => {
    if (aToken) {
      getAllDoctors()
    }
  }, [aToken, getAllDoctors])

  const handleResetSubmit = async (e) => {
    e.preventDefault()
    if (!resetTarget) return
    const ok = await resetDoctorPassword(resetTarget._id, newPassword)
    if (ok) {
      setResetTarget(null)
      setNewPassword('')
    }
  }

  return (
    <div className='m-5 max-h-[90vh] overflow-y-scroll'>
      <h1 className='text-lg font-medium'>All Doctors</h1>
      <div className='w-full flex flex-wrap gap-4 pt-5 gap-y-6'>
        {doctors.map((item, index) => (
          <div
            className='border border-[#DCE4E0] bg-white rounded-lg w-60 overflow-hidden hover:border-[#0D5C54] transition'
            key={item._id || index}
          >
            <img
              className='bg-[#EBF4F1] w-full aspect-[4/3] object-cover object-top'
              src={item.image}
              alt={item.name}
            />
            <div className='p-4 space-y-2'>
              <div>
                <p className='text-[#111C1A] text-base font-semibold'>
                  {item.name}
                </p>
                <p className='text-[#526360] text-xs'>{item.speciality}</p>
                {item.email && (
                  <p className='font-mono-label text-[11px] text-[#0D5C54] mt-1 break-all'>
                    {item.email}
                  </p>
                )}
              </div>

              <div className='pt-1 flex items-center justify-between gap-2 text-xs text-[#3B4C48]'>
                <label className='flex items-center gap-1.5 cursor-pointer'>
                  <input
                    className='accent-[#0D5C54]'
                    onChange={() => changeAvailability(item._id)}
                    type='checkbox'
                    checked={item.available}
                  />
                  <span>Available</span>
                </label>

                <button
                  type='button'
                  onClick={() => {
                    setResetTarget(item)
                    setNewPassword('')
                  }}
                  className='rounded border border-[#CFE0DA] bg-[#EBF4F1] px-2 py-1 text-[11px] font-semibold text-[#0D5C54] hover:border-[#0D5C54]'
                >
                  Set Password
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {resetTarget && (
        <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4'>
          <form
            onSubmit={handleResetSubmit}
            className='w-full max-w-md rounded-lg border border-[#DCE4E0] bg-white p-6 space-y-4'
          >
            <div className='flex items-center justify-between border-b border-[#EEF2F0] pb-3'>
              <div>
                <p className='font-mono-label text-xs uppercase text-[#0D5C54]'>
                  Doctor Credentials
                </p>
                <h2 className='text-lg font-semibold text-[#111C1A]'>
                  Set Password — {resetTarget.name}
                </h2>
              </div>
              <button
                type='button'
                onClick={() => setResetTarget(null)}
                className='rounded border border-[#DCE4E0] px-2.5 py-1 text-xs'
              >
                Close
              </button>
            </div>

            <div className='text-xs space-y-2'>
              <p className='text-[#526360]'>
                Login Email:{' '}
                <span className='font-mono-label font-semibold text-[#111C1A]'>
                  {resetTarget.email}
                </span>
              </p>
              <div>
                <label className='block font-semibold text-[#3B4C48] mb-1'>
                  New Password (min 8 chars)
                </label>
                <input
                  type='password'
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder='Enter new clinician password...'
                  className='w-full rounded border border-[#DCE4E0] bg-[#F8FAF9] px-3 py-2 text-xs focus:border-[#0D5C54] focus:bg-white focus:outline-none'
                />
              </div>
            </div>

            <div className='flex justify-end gap-2 pt-2'>
              <button
                type='button'
                onClick={() => setResetTarget(null)}
                className='rounded border border-[#DCE4E0] px-4 py-2 text-xs'
              >
                Cancel
              </button>
              <button
                type='submit'
                className='rounded bg-[#0D5C54] px-4 py-2 text-xs font-semibold text-white hover:bg-[#09413B]'
              >
                Save Password
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export default DoctorsList
