/**
 * Generates and downloads an .ics calendar event file for an Epione appointment.
 */
export function downloadAppointmentIcs(appointment) {
  if (!appointment?.slotDate || !appointment?.slotTime) return

  const [dayStr, monthStr, yearStr] = appointment.slotDate.split('_')
  const match = appointment.slotTime.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i)
  let hours = match ? parseInt(match[1], 10) : 10
  const minutes = match ? parseInt(match[2], 10) : 0
  const ampm = match?.[3]?.toUpperCase()
  if (ampm === 'PM' && hours < 12) hours += 12
  if (ampm === 'AM' && hours === 12) hours = 0

  const start = new Date(
    Number(yearStr),
    Number(monthStr) - 1,
    Number(dayStr),
    hours,
    minutes,
    0
  )
  const end = new Date(start.getTime() + 30 * 60 * 1000)

  const fmt = (d) =>
    d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')

  const docName = appointment.docData?.name || 'Epione Clinician'
  const speciality = appointment.docData?.speciality || 'Consultation'
  const location =
    appointment.mode === 'video'
      ? 'Epione Online Video Consult'
      : [appointment.docData?.address?.line1, appointment.docData?.address?.line2]
          .filter(Boolean)
          .join(', ') || 'Epione Clinic'

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Epione Health//Appointments//EN',
    'BEGIN:VEVENT',
    `UID:${appointment._id}@epione.health`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:Epione Visit — ${docName} (${speciality})`,
    `DESCRIPTION:Appointment Mode: ${appointment.mode || 'in-person'} | ID: ${appointment._id}`,
    `LOCATION:${location}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ]

  const blob = new Blob([lines.join('\r\n')], {
    type: 'text/calendar;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `epione-${appointment.slotDate}.ics`
  a.click()
  URL.revokeObjectURL(url)
}
