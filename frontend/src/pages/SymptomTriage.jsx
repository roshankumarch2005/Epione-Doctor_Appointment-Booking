import React, { useContext, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { toast } from 'react-toastify'
import { AppContext } from '../context/AppContext'

const EXAMPLE_PROMPTS = [
  'Recurring throbbing migraine on one side with light sensitivity for 3 days',
  'Acidity and upper stomach discomfort after dinner for the past week',
  'Itchy dry skin patches on arms and forehead since last month',
  'Mild fever, sore throat, and cough since yesterday morning',
]

const URGENCY_STYLES = {
  urgent: 'border-red-600 bg-red-50 text-red-800',
  soon: 'border-amber-600 bg-amber-50 text-amber-800',
  routine: 'border-[#CFE0DA] bg-[#EBF4F1] text-[#0D5C54]',
}

const SymptomTriage = () => {
  const { backendUrl, currencySymbol } = useContext(AppContext)
  const navigate = useNavigate()

  const [symptoms, setSymptoms] = useState('')
  const [maxFees, setMaxFees] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!symptoms.trim()) {
      return toast.warning('Describe your symptoms first')
    }
    setLoading(true)
    try {
      const { data } = await axios.post(`${backendUrl}/api/user/triage`, {
        symptoms,
        maxFees: maxFees ? Number(maxFees) : null,
      })
      if (data.success) {
        setResult(data.triage)
      } else {
        toast.error(data.message || 'Unable to run triage')
      }
    } catch (error) {
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className='py-10'>
      <div className='border-b border-[#DCE4E0] pb-4'>
        <p className='font-mono-label text-[11px] uppercase tracking-wider text-[#0D5C54]'>
          Clinical Intake Triage
        </p>
        <h1 className='font-serif-display mt-1 text-3xl text-[#111C1A]'>
          Symptom Triage &amp; Slot Matcher
        </h1>
        <p className='mt-2 max-w-2xl text-sm text-[#526360]'>
          Describe what you are experiencing. Epione matches the right department
          against live clinician availability and open 30-minute consultation slots.
        </p>
      </div>

      <div className='mt-7 grid lg:grid-cols-12 gap-6 items-start'>
        <form
          onSubmit={handleSubmit}
          className='lg:col-span-5 rounded-lg border border-[#DCE4E0] bg-white p-6 space-y-4'
        >
          <div>
            <label className='block text-xs font-semibold uppercase tracking-wider text-[#3B4C48] mb-2'>
              Describe Symptoms &amp; Duration
            </label>
            <textarea
              rows={4}
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              placeholder='Example: Frequent headaches behind my eyes for 4 days, mild nausea...'
              className='w-full rounded-md border border-[#DCE4E0] bg-[#F8FAF9] px-3.5 py-2.5 text-sm text-[#111C1A] focus:border-[#0D5C54] focus:bg-white focus:outline-none'
            />
          </div>

          <div>
            <label className='block text-xs font-semibold uppercase tracking-wider text-[#3B4C48] mb-1.5'>
              Max Consultation Fee ({currencySymbol}) · Optional
            </label>
            <input
              type='number'
              min='0'
              value={maxFees}
              onChange={(e) => setMaxFees(e.target.value)}
              placeholder='e.g. 800'
              className='w-full rounded-md border border-[#DCE4E0] bg-[#F8FAF9] px-3.5 py-2 text-sm text-[#111C1A] focus:border-[#0D5C54] focus:bg-white focus:outline-none'
            />
          </div>

          <button
            type='submit'
            disabled={loading}
            className='w-full rounded-md bg-[#0D5C54] py-2.5 text-sm font-medium text-white transition hover:bg-[#09413B] disabled:opacity-60'
          >
            {loading ? 'Matching department & open slots...' : 'Find Matching Doctors'}
          </button>

          <div className='border-t border-[#EEF2F0] pt-4'>
            <p className='font-mono-label text-[11px] uppercase tracking-wider text-[#526360] mb-2'>
              Quick examples
            </p>
            <div className='flex flex-col gap-1.5'>
              {EXAMPLE_PROMPTS.map((item) => (
                <button
                  key={item}
                  type='button'
                  onClick={() => setSymptoms(item)}
                  className='text-left rounded border border-[#E5ECE9] bg-[#F8FAF9] px-3 py-2 text-xs text-[#3B4C48] hover:border-[#0D5C54]'
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </form>

        <div className='lg:col-span-7 space-y-4'>
          {!result ? (
            <div className='rounded-lg border border-dashed border-[#C7D3CE] bg-white p-10 text-center'>
              <p className='text-sm font-medium text-[#111C1A]'>
                Ready for intake assessment
              </p>
              <p className='mt-1 text-xs text-[#526360]'>
                Submit symptoms on the left to view urgency routing, follow-up
                prep questions, and live bookable slots.
              </p>
            </div>
          ) : (
            <>
              {result.redFlagAlert && (
                <div className='rounded-md border border-red-600 bg-red-50 p-4 text-sm text-red-900'>
                  <p className='font-semibold'>Emergency Warning</p>
                  <p className='mt-1 text-xs'>{result.redFlagAlert}</p>
                </div>
              )}

              <div className='rounded-lg border border-[#DCE4E0] bg-white p-6'>
                <div className='flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF2F0] pb-4'>
                  <div>
                    <p className='font-mono-label text-[11px] uppercase tracking-wider text-[#526360]'>
                      Recommended Department
                    </p>
                    <h2 className='font-serif-display text-2xl text-[#111C1A]'>
                      {result.recommendedSpeciality}
                    </h2>
                  </div>
                  <div className='flex items-center gap-2'>
                    <span
                      className={`font-mono-label rounded border px-2.5 py-1 text-xs font-semibold uppercase ${
                        URGENCY_STYLES[result.urgency] || URGENCY_STYLES.routine
                      }`}
                    >
                      Priority: {result.urgency}
                    </span>
                    <span className='font-mono-label rounded border border-[#DCE4E0] bg-[#F8FAF9] px-2.5 py-1 text-[11px] text-[#526360]'>
                      {result.engine}
                    </span>
                  </div>
                </div>

                <p className='mt-4 text-sm text-[#3B4C48] leading-relaxed'>
                  {result.reasoning}
                </p>

                {result.intakeQuestions?.length > 0 && (
                  <div className='mt-4 rounded border border-[#E5ECE9] bg-[#F8FAF9] p-3.5'>
                    <p className='font-mono-label text-[11px] uppercase tracking-wider text-[#0D5C54] mb-1.5'>
                      Helpful Details to Share With Your Doctor
                    </p>
                    <ul className='list-disc pl-4 space-y-1 text-xs text-[#455653]'>
                      {result.intakeQuestions.map((q, idx) => (
                        <li key={idx}>{q}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <p className='mt-3 text-[11px] text-[#6E7F7C]'>{result.disclaimer}</p>
              </div>

              <div className='space-y-3'>
                <h3 className='font-mono-label text-xs uppercase tracking-wider text-[#526360]'>
                  Available Specialists &amp; Next Open Slots ({result.matchedDoctors?.length || 0})
                </h3>
                {result.matchedDoctors?.map((doc) => (
                  <div
                    key={doc._id}
                    className='rounded-lg border border-[#DCE4E0] bg-white p-5 flex flex-col sm:flex-row gap-4 justify-between'
                  >
                    <div className='flex gap-4'>
                      <img
                        src={doc.image}
                        alt={doc.name}
                        className='w-16 h-16 rounded-md object-cover object-top border border-[#DCE4E0] bg-[#EBF4F1]'
                      />
                      <div>
                        <p className='text-base font-semibold text-[#111C1A]'>
                          {doc.name}
                        </p>
                        <p className='text-xs text-[#0D5C54]'>
                          {doc.speciality} · {doc.experience}
                        </p>
                        <p className='font-mono-label mt-1 text-xs text-[#3B4C48]'>
                          Fee: {currencySymbol} {doc.fees}
                        </p>
                        {doc.nextSlots?.length > 0 && (
                          <div className='mt-2.5 flex flex-wrap gap-1.5'>
                            {doc.nextSlots.map((slot, idx) => (
                              <button
                                key={idx}
                                type='button'
                                onClick={() =>
                                  navigate(`/appointment/${doc._id}`, {
                                    state: {
                                      preselectedSlot: slot,
                                      triageReason: symptoms.trim(),
                                      urgency: result.urgency,
                                    },
                                  })
                                }
                                className='font-mono-label rounded border border-[#CFE0DA] bg-[#EBF4F1] px-2 py-1 text-[11px] text-[#0D5C54] hover:border-[#0D5C54]'
                              >
                                {slot.slotDate.replace(/_/g, '/')} · {slot.slotTime}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className='flex sm:flex-col justify-end shrink-0'>
                      <button
                        type='button'
                        onClick={() =>
                          navigate(`/appointment/${doc._id}`, {
                            state: {
                              triageReason: symptoms.trim(),
                              urgency: result.urgency,
                            },
                          })
                        }
                        className='rounded-md bg-[#0D5C54] px-4 py-2 text-xs font-medium text-white hover:bg-[#09413B]'
                      >
                        Book Visit →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default SymptomTriage
