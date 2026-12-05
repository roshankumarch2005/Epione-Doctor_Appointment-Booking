import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AGE_PLAYBOOKS,
  CONDITION_GUIDES,
  DAILY_HABITS,
  YOGA_BREATH_ROUTINES,
} from '../data/wellnessGuideData'

const CHECKLIST_STORAGE_KEY = 'epione_daily_wellness_checks'

const CareGuide = () => {
  const navigate = useNavigate()

  const [activeSection, setActiveSection] = useState('all') // all | daily | conditions | age | yoga
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedConditionId, setSelectedConditionId] = useState(
    CONDITION_GUIDES[0].id
  )
  const [selectedAgeId, setSelectedAgeId] = useState('adults')

  const [checkedIds, setCheckedIds] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CHECKLIST_STORAGE_KEY) || '{}')
      const todayKey = new Date().toISOString().slice(0, 10)
      return saved.date === todayKey && Array.isArray(saved.ids) ? saved.ids : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    try {
      const todayKey = new Date().toISOString().slice(0, 10)
      localStorage.setItem(
        CHECKLIST_STORAGE_KEY,
        JSON.stringify({ date: todayKey, ids: checkedIds })
      )
    } catch {
      // Ignore storage errors
    }
  }, [checkedIds])

  const toggleHabitCheck = (id) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const normalizedQuery = searchQuery.trim().toLowerCase()

  const filteredHabits = useMemo(() => {
    if (!normalizedQuery) return DAILY_HABITS
    return DAILY_HABITS.filter(
      (h) =>
        h.title.toLowerCase().includes(normalizedQuery) ||
        h.summary.toLowerCase().includes(normalizedQuery) ||
        h.category.toLowerCase().includes(normalizedQuery) ||
        h.actionSteps.some((s) => s.toLowerCase().includes(normalizedQuery))
    )
  }, [normalizedQuery])

  const filteredConditions = useMemo(() => {
    if (!normalizedQuery) return CONDITION_GUIDES
    return CONDITION_GUIDES.filter(
      (c) =>
        c.name.toLowerCase().includes(normalizedQuery) ||
        c.overview.toLowerCase().includes(normalizedQuery) ||
        c.yogaAndActivity.toLowerCase().includes(normalizedQuery) ||
        c.dailySchedule.some((s) => s.toLowerCase().includes(normalizedQuery)) ||
        c.eatMore.some((s) => s.toLowerCase().includes(normalizedQuery))
    )
  }, [normalizedQuery])

  const activeCondition =
    filteredConditions.find((c) => c.id === selectedConditionId) ||
    filteredConditions[0] ||
    CONDITION_GUIDES[0]

  const activeAgePlaybook =
    AGE_PLAYBOOKS.find((a) => a.id === selectedAgeId) || AGE_PLAYBOOKS[2]

  const showSection = (sec) =>
    activeSection === 'all' || activeSection === sec

  return (
    <div className='py-10 space-y-8'>
      {/* Header */}
      <section className='rounded-lg border border-[#CFE0DA] bg-[#EBF4F1] p-6 sm:p-8'>
        <div className='flex flex-col lg:flex-row lg:items-end justify-between gap-6'>
          <div className='max-w-2xl'>
            <p className='font-mono-label text-[11px] uppercase tracking-wider text-[#0D5C54]'>
              Preventive Care &amp; Daily Clinical Playbook
            </p>
            <h1 className='font-serif-display mt-1.5 text-3xl sm:text-4xl text-[#111C1A]'>
              Wellness, Disease Management &amp; Age Guide
            </h1>
            <p className='mt-2.5 text-sm leading-relaxed text-[#455653]'>
              Practical daily routines covering hydration, yoga, blood sugar &amp; BP
              control, digestion, and age-specific behavior—organized clearly so
              patients know what to practice between clinic visits.
            </p>
          </div>

          <div className='w-full lg:w-80 space-y-2'>
            <input
              type='text'
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder='Search sugar, BP, yoga, water, migraine...'
              className='w-full rounded-md border border-[#BDD3CB] bg-white px-3.5 py-2.5 text-xs text-[#111C1A] focus:border-[#0D5C54] focus:outline-none'
            />
            <div className='flex items-center justify-between text-[11px] text-[#3B4C48] font-mono-label'>
              <span>Today&apos;s Habit Progress:</span>
              <span className='font-semibold text-[#0D5C54]'>
                {checkedIds.length} / {DAILY_HABITS.length} done
              </span>
            </div>
          </div>
        </div>

        {/* Section Filter Tabs */}
        <div className='mt-6 flex flex-wrap gap-2 border-t border-[#CFE0DA] pt-4'>
          {[
            { id: 'all', label: 'All Guides' },
            { id: 'daily', label: 'Daily Foundations & Checklist' },
            { id: 'conditions', label: 'Condition Playbooks (Sugar, BP...)' },
            { id: 'age', label: 'Care By Age Group' },
            { id: 'yoga', label: 'Yoga & Breathing' },
          ].map((tab) => (
            <button
              key={tab.id}
              type='button'
              onClick={() => setActiveSection(tab.id)}
              className={`rounded-md border px-3.5 py-1.5 text-xs font-semibold transition ${
                activeSection === tab.id
                  ? 'border-[#0D5C54] bg-[#0D5C54] text-white'
                  : 'border-[#BDD3CB] bg-white text-[#3B4C48] hover:border-[#0D5C54]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {/* Section 1: Daily Foundations & Interactive Checklist */}
      {showSection('daily') && (
        <section className='space-y-4'>
          <div className='flex flex-wrap items-end justify-between gap-2 border-b border-[#DCE4E0] pb-3'>
            <div>
              <p className='font-mono-label text-[11px] uppercase tracking-wider text-[#0D5C54]'>
                Part 01 · Everyday Foundations
              </p>
              <h2 className='font-serif-display text-2xl text-[#111C1A]'>
                Daily Health Habits &amp; Routine Tracker
              </h2>
            </div>
            <button
              type='button'
              onClick={() => setCheckedIds([])}
              className='font-mono-label rounded border border-[#DCE4E0] bg-white px-3 py-1 text-[11px] text-[#526360] hover:border-[#0D5C54]'
            >
              Reset Today&apos;s Checks
            </button>
          </div>

          {filteredHabits.length === 0 ? (
            <p className='text-sm text-[#526360]'>
              No daily habits match &quot;{searchQuery}&quot;.
            </p>
          ) : (
            <div className='grid sm:grid-cols-2 lg:grid-cols-4 gap-4'>
              {filteredHabits.map((habit) => {
                const checked = checkedIds.includes(habit.id)
                return (
                  <article
                    key={habit.id}
                    className={`rounded-lg border p-4 flex flex-col justify-between transition ${
                      checked
                        ? 'border-[#0D5C54] bg-[#F2F8F6]'
                        : 'border-[#DCE4E0] bg-white'
                    }`}
                  >
                    <div>
                      <div className='flex items-center justify-between gap-2'>
                        <span className='font-mono-label rounded border border-[#CFE0DA] bg-[#EBF4F1] px-2 py-0.5 text-[10px] font-medium text-[#0D5C54]'>
                          {habit.category}
                        </span>
                        <span className='font-mono-label text-[10px] text-[#6E7F7C]'>
                          {habit.timeWindow}
                        </span>
                      </div>

                      <h3 className='mt-2.5 text-base font-semibold text-[#111C1A]'>
                        {habit.title}
                      </h3>
                      <p className='mt-1.5 text-sm text-[#526360] leading-relaxed'>
                        {habit.summary}
                      </p>

                      <ul className='mt-3 list-disc pl-4 space-y-1.5 text-xs text-[#3B4C48] leading-relaxed'>
                        {habit.actionSteps.map((step, i) => (
                          <li key={i}>{step}</li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type='button'
                      onClick={() => toggleHabitCheck(habit.id)}
                      className={`mt-4 w-full rounded border py-1.5 text-xs font-semibold transition ${
                        checked
                          ? 'border-[#0D5C54] bg-[#0D5C54] text-white'
                          : 'border-[#DCE4E0] bg-[#F8FAF9] text-[#111C1A] hover:border-[#0D5C54]'
                      }`}
                    >
                      {checked ? '✓ Completed Today' : 'Mark Done Today'}
                    </button>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      )}

      {/* Section 2: Common Conditions Daily Care Playbooks */}
      {showSection('conditions') && (
        <section className='space-y-4'>
          <div className='border-b border-[#DCE4E0] pb-3'>
            <p className='font-mono-label text-[11px] uppercase tracking-wider text-[#0D5C54]'>
              Part 02 · Chronic &amp; Common Conditions
            </p>
            <h2 className='font-serif-display text-2xl text-[#111C1A]'>
              What Patients With Sugar, BP &amp; Common Conditions Should Do Daily
            </h2>
          </div>

          <div className='grid lg:grid-cols-12 gap-5 items-start'>
            <div className='lg:col-span-4 space-y-2'>
              {filteredConditions.map((cond) => (
                <button
                  key={cond.id}
                  type='button'
                  onClick={() => setSelectedConditionId(cond.id)}
                  className={`w-full text-left rounded-md border px-4 py-3 transition ${
                    activeCondition.id === cond.id
                      ? 'border-[#0D5C54] bg-[#0D5C54] text-white'
                      : 'border-[#DCE4E0] bg-white text-[#111C1A] hover:border-[#0D5C54]'
                  }`}
                >
                  <div className='flex items-center justify-between gap-2'>
                    <span className='text-sm font-semibold'>{cond.name}</span>
                    <span
                      className={`font-mono-label text-[10px] px-1.5 py-0.5 rounded border ${
                        activeCondition.id === cond.id
                          ? 'border-[#3C837B] bg-[#09413B] text-[#D1EAE4]'
                          : 'border-[#DCE4E0] bg-[#F8FAF9] text-[#526360]'
                      }`}
                    >
                      {cond.tag}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            <div className='lg:col-span-8 rounded-lg border border-[#DCE4E0] bg-white p-6 space-y-5'>
              <div className='flex flex-wrap items-start justify-between gap-3 border-b border-[#EEF2F0] pb-4'>
                <div>
                  <span className='font-mono-label text-[11px] uppercase text-[#0D5C54]'>
                    {activeCondition.tag} · Daily Protocol
                  </span>
                  <h3 className='font-serif-display text-2xl text-[#111C1A] mt-0.5'>
                    {activeCondition.name}
                  </h3>
                  <p className='mt-1.5 text-sm text-[#526360]'>
                    {activeCondition.overview}
                  </p>
                </div>

                <div className='flex flex-wrap gap-2'>
                  <button
                    type='button'
                    onClick={() =>
                      navigate(
                        `/doctors/${encodeURIComponent(activeCondition.speciality)}`
                      )
                    }
                    className='rounded bg-[#0D5C54] px-4 py-2 text-xs font-semibold text-white hover:bg-[#09413B]'
                  >
                    Consult {activeCondition.speciality} →
                  </button>
                  <button
                    type='button'
                    onClick={() => navigate('/triage')}
                    className='rounded border border-[#DCE4E0] bg-[#F8FAF9] px-3 py-2 text-xs font-medium text-[#111C1A] hover:border-[#0D5C54]'
                  >
                    Symptom Check
                  </button>
                </div>
              </div>

              <div>
                <p className='font-mono-label text-xs uppercase text-[#0D5C54] mb-2'>
                  Morning → Night Daily Routine
                </p>
                <div className='grid sm:grid-cols-2 gap-3'>
                  {activeCondition.dailySchedule.map((item, idx) => (
                    <div
                      key={idx}
                      className='rounded border border-[#E5ECE9] bg-[#F8FAF9] p-3.5 text-sm text-[#111C1A] leading-relaxed'
                    >
                      {item}
                    </div>
                  ))}
                </div>
              </div>

              <div className='grid sm:grid-cols-2 gap-3 text-sm'>
                <div className='rounded border border-[#CFE0DA] bg-[#EBF4F1] p-4'>
                  <p className='font-mono-label text-xs uppercase text-[#0D5C54] mb-1'>
                    Prioritize on Your Plate
                  </p>
                  <p className='text-[#111C1A] leading-relaxed'>
                    {activeCondition.eatMore.join('; ')}
                  </p>
                </div>
                <div className='rounded border border-amber-200 bg-amber-50 p-4'>
                  <p className='font-mono-label text-xs uppercase text-amber-800 mb-1'>
                    Limit or Avoid
                  </p>
                  <p className='text-amber-950 leading-relaxed'>
                    {activeCondition.limitItems.join('; ')}
                  </p>
                </div>
              </div>

              <div className='rounded border border-[#DCE4E0] bg-[#F8FAF9] p-4 text-sm'>
                <p className='font-mono-label text-xs uppercase text-[#0D5C54] mb-1'>
                  Exercise &amp; Yoga Focus
                </p>
                <p className='text-[#3B4C48] leading-relaxed'>{activeCondition.yogaAndActivity}</p>
              </div>

              <div className='rounded border border-red-200 bg-red-50 p-4 text-sm text-red-900'>
                <p className='font-semibold'>Warning Signs — Seek Prompt Care</p>
                <p className='mt-0.5 leading-relaxed'>{activeCondition.redFlags}</p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Section 3: Behavior & Health Care Based on Age Group */}
      {showSection('age') && (
        <section className='space-y-4'>
          <div className='border-b border-[#DCE4E0] pb-3'>
            <p className='font-mono-label text-[11px] uppercase tracking-wider text-[#0D5C54]'>
              Part 03 · Life-Stage Playbook
            </p>
            <h2 className='font-serif-display text-2xl text-[#111C1A]'>
              How to Care &amp; Behave Based on Age Group
            </h2>
          </div>

          <div className='flex flex-wrap gap-2'>
            {AGE_PLAYBOOKS.map((age) => (
              <button
                key={age.id}
                type='button'
                onClick={() => setSelectedAgeId(age.id)}
                className={`rounded-md border px-4 py-2 text-xs font-semibold transition ${
                  activeAgePlaybook.id === age.id
                    ? 'border-[#0D5C54] bg-[#0D5C54] text-white'
                    : 'border-[#DCE4E0] bg-white text-[#3B4C48] hover:border-[#0D5C54]'
                }`}
              >
                {age.range} · {age.label}
              </button>
            ))}
          </div>

          <div className='rounded-lg border border-[#DCE4E0] bg-white p-6 space-y-5'>
            <div className='flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF2F0] pb-4'>
              <div>
                <span className='font-mono-label text-[11px] uppercase text-[#0D5C54]'>
                  {activeAgePlaybook.range} · Clinical Focus
                </span>
                <h3 className='font-serif-display text-2xl text-[#111C1A] mt-0.5'>
                  {activeAgePlaybook.label} — {activeAgePlaybook.focus}
                </h3>
              </div>
              <div className='flex flex-wrap items-center gap-2'>
                <span className='font-mono-label rounded border border-[#CFE0DA] bg-[#EBF4F1] px-3 py-1 text-xs font-medium text-[#0D5C54]'>
                  Sleep Target: {activeAgePlaybook.sleepTarget}
                </span>
                <button
                  type='button'
                  onClick={() =>
                    navigate(
                      `/doctors/${encodeURIComponent(activeAgePlaybook.speciality)}`
                    )
                  }
                  className='rounded bg-[#0D5C54] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#09413B]'
                >
                  Book Checkup ({activeAgePlaybook.speciality}) →
                </button>
              </div>
            </div>

            <div className='grid sm:grid-cols-2 gap-3'>
              {activeAgePlaybook.habits.map((h, i) => (
                <div
                  key={i}
                  className='rounded border border-[#E5ECE9] bg-[#F8FAF9] p-4 text-sm text-[#111C1A] leading-relaxed'
                >
                  {h}
                </div>
              ))}
            </div>

            <div className='rounded border border-[#CFE0DA] bg-[#EBF4F1] px-4 py-3.5 text-sm text-[#111C1A]'>
              <span className='font-mono-label font-semibold text-xs text-[#0D5C54] uppercase mr-2'>
                Recommended Screening Cadence:
              </span>
              {activeAgePlaybook.screeningTip}
            </div>
          </div>
        </section>
      )}

      {/* Section 4: Guided Yoga & Pranayama Mini-Cards */}
      {showSection('yoga') && (
        <section className='space-y-4'>
          <div className='border-b border-[#DCE4E0] pb-3'>
            <p className='font-mono-label text-[11px] uppercase tracking-wider text-[#0D5C54]'>
              Part 04 · Yoga, Spine Mobility &amp; Breathwork
            </p>
            <h2 className='font-serif-display text-2xl text-[#111C1A]'>
              Practical 5–10 Minute Sequences Anyone Can Do Daily
            </h2>
          </div>

          <div className='grid sm:grid-cols-2 lg:grid-cols-4 gap-4'>
            {YOGA_BREATH_ROUTINES.map((item) => (
              <div
                key={item.name}
                className='rounded-lg border border-[#DCE4E0] bg-white p-5 space-y-2.5'
              >
                <p className='font-mono-label text-xs uppercase text-[#0D5C54]'>
                  {item.duration}
                </p>
                <h3 className='text-base font-semibold text-[#111C1A]'>
                  {item.name}
                </h3>
                <p className='text-sm text-[#3B4C48] leading-relaxed'>
                  <span className='font-semibold'>Benefit: </span>
                  {item.benefit}
                </p>
                <p className='rounded border border-[#E5ECE9] bg-[#F8FAF9] p-3 text-xs text-[#526360] leading-relaxed'>
                  {item.howTo}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      <p className='border-t border-[#DCE4E0] pt-4 text-[11px] text-[#6E7F7C]'>
        Medical Note: This guide is for general preventive wellness education and
        daily habit structuring. Always personalize medication dosages, exercise
        intensity, and diet plans with a licensed Epione Health clinician.
      </p>
    </div>
  )
}

export default CareGuide
