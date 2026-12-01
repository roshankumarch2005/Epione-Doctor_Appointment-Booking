import React, { useContext, useState } from 'react'
import { AppContext } from '../context/AppContext'
import axios from 'axios'
import { toast } from 'react-toastify'
import { assets } from '../assets/assets'

const MyProfile = () => {
  const [isEdit, setIsEdit] = useState(false)
  const [image, setImage] = useState(false)

  const { token, backendUrl, userData, setUserData, loadUserProfileData } =
    useContext(AppContext)

  const updateUserProfileData = async () => {
    try {
      const formData = new FormData()
      formData.append('name', userData.name)
      formData.append('phone', userData.phone)
      formData.append('address', JSON.stringify(userData.address))
      formData.append('gender', userData.gender)
      formData.append('dob', userData.dob)
      if (image) formData.append('image', image)

      const { data } = await axios.post(
        backendUrl + '/api/user/update-profile',
        formData,
        { headers: { token } }
      )

      if (data.success) {
        toast.success(data.message)
        await loadUserProfileData()
        setIsEdit(false)
        setImage(false)
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      console.log(error)
      toast.error(error.message)
    }
  }

  return userData ? (
    <div className='py-10 max-w-xl'>
      <div className='rounded-lg border border-[#DCE4E0] bg-white p-6 sm:p-8 text-sm'>
        <div className='flex items-center gap-5 border-b border-[#EEF2F0] pb-6'>
          {isEdit ? (
            <label htmlFor='image' className='cursor-pointer relative'>
              <img
                className='h-24 w-24 rounded-lg object-cover border border-[#DCE4E0] opacity-80'
                src={image ? URL.createObjectURL(image) : userData.image}
                alt={userData.name}
              />
              {!image && (
                <img
                  className='w-7 absolute bottom-2 right-2'
                  src={assets.upload_icon}
                  alt='Upload avatar'
                />
              )}
              <input
                onChange={(e) => setImage(e.target.files[0])}
                type='file'
                id='image'
                hidden
              />
            </label>
          ) : (
            <img
              className='h-24 w-24 rounded-lg object-cover border border-[#DCE4E0]'
              src={userData.image}
              alt={userData.name}
            />
          )}

          <div>
            {isEdit ? (
              <input
                className='rounded-md border border-[#CBD6D1] bg-[#F8FAF9] px-3 py-1.5 text-xl font-semibold text-[#111C1A]'
                type='text'
                onChange={(e) =>
                  setUserData((prev) => ({ ...prev, name: e.target.value }))
                }
                value={userData.name}
              />
            ) : (
              <h1 className='font-serif-display text-2xl text-[#111C1A]'>
                {userData.name}
              </h1>
            )}
            <p className='mt-1 text-xs text-[#526360]'>{userData.email}</p>
          </div>
        </div>

        <div className='mt-6 space-y-6'>
          <div>
            <p className='font-mono-label text-[11px] uppercase tracking-wider text-[#0D5C54]'>
              Contact Information
            </p>
            <div className='grid grid-cols-[120px_1fr] gap-y-3 mt-3 text-[#3B4C48]'>
              <p className='font-medium'>Phone</p>
              {isEdit ? (
                <input
                  className='rounded border border-[#CBD6D1] bg-[#F8FAF9] px-2.5 py-1 max-w-xs'
                  type='text'
                  onChange={(e) =>
                    setUserData((prev) => ({ ...prev, phone: e.target.value }))
                  }
                  value={userData.phone}
                />
              ) : (
                <p>{userData.phone}</p>
              )}

              <p className='font-medium'>Address</p>
              {isEdit ? (
                <div className='space-y-2 max-w-xs'>
                  <input
                    className='w-full rounded border border-[#CBD6D1] bg-[#F8FAF9] px-2.5 py-1'
                    type='text'
                    onChange={(e) =>
                      setUserData((prev) => ({
                        ...prev,
                        address: { ...(prev.address || {}), line1: e.target.value },
                      }))
                    }
                    value={userData.address?.line1 || ''}
                  />
                  <input
                    className='w-full rounded border border-[#CBD6D1] bg-[#F8FAF9] px-2.5 py-1'
                    type='text'
                    onChange={(e) =>
                      setUserData((prev) => ({
                        ...prev,
                        address: { ...(prev.address || {}), line2: e.target.value },
                      }))
                    }
                    value={userData.address?.line2 || ''}
                  />
                </div>
              ) : (
                <p className='text-[#526360]'>
                  {userData.address?.line1}
                  <br />
                  {userData.address?.line2}
                </p>
              )}
            </div>
          </div>

          <div className='border-t border-[#EEF2F0] pt-5'>
            <p className='font-mono-label text-[11px] uppercase tracking-wider text-[#0D5C54]'>
              Basic Information
            </p>
            <div className='grid grid-cols-[120px_1fr] gap-y-3 mt-3 text-[#3B4C48]'>
              <p className='font-medium'>Gender</p>
              {isEdit ? (
                <select
                  className='rounded border border-[#CBD6D1] bg-[#F8FAF9] px-2.5 py-1 max-w-40'
                  onChange={(e) =>
                    setUserData((prev) => ({ ...prev, gender: e.target.value }))
                  }
                  value={userData.gender}
                >
                  <option value='Not Selected'>Not Selected</option>
                  <option value='Male'>Male</option>
                  <option value='Female'>Female</option>
                </select>
              ) : (
                <p className='text-[#526360]'>{userData.gender}</p>
              )}

              <p className='font-medium'>Date of Birth</p>
              {isEdit ? (
                <input
                  className='rounded border border-[#CBD6D1] bg-[#F8FAF9] px-2.5 py-1 max-w-40'
                  type='date'
                  onChange={(e) =>
                    setUserData((prev) => ({ ...prev, dob: e.target.value }))
                  }
                  value={userData.dob}
                />
              ) : (
                <p className='text-[#526360]'>{userData.dob}</p>
              )}
            </div>
          </div>
        </div>

        <div className='mt-8 border-t border-[#EEF2F0] pt-5'>
          {isEdit ? (
            <button
              type='button'
              onClick={updateUserProfileData}
              className='rounded-md bg-[#0D5C54] px-6 py-2 text-sm font-medium text-white transition hover:bg-[#09413B]'
            >
              Save changes
            </button>
          ) : (
            <button
              type='button'
              onClick={() => setIsEdit(true)}
              className='rounded-md border border-[#0D5C54] px-6 py-2 text-sm font-medium text-[#0D5C54] transition hover:bg-[#EBF4F1]'
            >
              Edit profile
            </button>
          )}
        </div>
      </div>
    </div>
  ) : null
}

export default MyProfile
