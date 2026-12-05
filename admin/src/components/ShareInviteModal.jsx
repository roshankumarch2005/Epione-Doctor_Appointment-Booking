import React, { useState } from 'react'
import axios from 'axios'
import { toast } from 'react-toastify'

const ShareInviteModal = ({
  appointment,
  endpoint,
  authHeaders,
  frontendBaseUrl,
  onClose,
}) => {
  const [recipientEmail, setRecipientEmail] = useState(
    appointment?.userData?.email || ''
  )
  const [note, setNote] = useState('')
  const [sending, setSending] = useState(false)
  const [shareResult, setShareResult] = useState(null)

  const handleSend = async (e) => {
    e.preventDefault()
    if (!recipientEmail.trim()) {
      return toast.warning('Enter a recipient email address')
    }
    setSending(true)
    try {
      const { data } = await axios.post(
        endpoint,
        {
          recipientEmail: recipientEmail.trim(),
          note: note.trim(),
          frontendBaseUrl,
        },
        { headers: authHeaders }
      )
      if (data.success) {
        setShareResult(data)
        if (data.deliveryMode === 'smtp' || data.deliveryMode === 'resend') {
          toast.success(data.message)
        } else {
          toast.info(
            data.fallbackReason
              ? `Invite ready (${data.fallbackReason}) — click Send via Gmail Web or Copy Link below.`
              : 'Invite generated! Configure SMTP_USER/SMTP_PASS or click Open in Gmail below.'
          )
        }
      } else {
        toast.error(data.message || 'Could not send email invite')
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message)
    } finally {
      setSending(false)
    }
  }

  const copyLink = async () => {
    if (!shareResult?.consultUrl) return
    try {
      await navigator.clipboard.writeText(shareResult.consultUrl)
      toast.success('Consultation link copied')
    } catch {
      toast.info('Copy the link from the box below')
    }
  }

  const isLiveEmail =
    shareResult?.deliveryMode === 'smtp' ||
    shareResult?.deliveryMode === 'resend'

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4'>
      <div className='w-full max-w-lg rounded-lg border border-[#DCE4E0] bg-white p-6 space-y-4'>
        <div className='flex items-center justify-between border-b border-[#EEF2F0] pb-3'>
          <div>
            <p className='font-mono-label text-xs uppercase text-[#0D5C54]'>
              Direct Email Delivery (Nodemailer)
            </p>
            <h2 className='text-xl font-semibold text-[#111C1A]'>
              Share Consultation Link
            </h2>
          </div>
          <button
            type='button'
            onClick={onClose}
            className='rounded border border-[#DCE4E0] px-3 py-1.5 text-sm text-[#526360]'
          >
            Close
          </button>
        </div>

        <form onSubmit={handleSend} className='space-y-3 text-sm'>
          <div>
            <label className='block font-semibold text-[#3B4C48] mb-1'>
              Recipient Email
            </label>
            <input
              type='email'
              required
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder='patient@example.com'
              className='w-full rounded border border-[#DCE4E0] bg-[#F8FAF9] px-3.5 py-2.5 text-sm focus:border-[#0D5C54] focus:bg-white focus:outline-none'
            />
          </div>

          <div>
            <label className='block font-semibold text-[#3B4C48] mb-1'>
              Note in Email (Optional)
            </label>
            <input
              type='text'
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder='e.g. Join 5 mins early with your lab report...'
              className='w-full rounded border border-[#DCE4E0] bg-[#F8FAF9] px-3.5 py-2.5 text-sm focus:border-[#0D5C54] focus:bg-white focus:outline-none'
            />
          </div>

          <button
            type='submit'
            disabled={sending}
            className='w-full rounded bg-[#0D5C54] py-2.5 text-sm font-semibold text-white hover:bg-[#09413B] disabled:opacity-60'
          >
            {sending ? 'Sending Invite Email...' : 'Send Video Call Link to Mail'}
          </button>
        </form>

        {shareResult && (
          <div
            className={`rounded border p-4 space-y-3 text-sm ${
              isLiveEmail
                ? 'border-[#CFE0DA] bg-[#EBF4F1]'
                : 'border-amber-300 bg-amber-50'
            }`}
          >
            <p
              className={`font-semibold ${
                isLiveEmail ? 'text-[#0D5C54]' : 'text-amber-900'
              }`}
            >
              {isLiveEmail
                ? `Email sent directly to ${shareResult.recipientEmail}`
                : shareResult.fallbackReason
                  ? `Auto-email fell back (${shareResult.fallbackReason}) — your invite link is ready below.`
                  : 'Notice: Auto-SMTP is not set in backend/.env yet, so this did NOT reach your real Gmail inbox automatically.'}
            </p>

            {!isLiveEmail && (
              <p className='text-xs text-amber-900 leading-relaxed'>
                Click <strong>Send via Gmail Web ↗</strong> below to send immediately
                from your browser, or add <code className='font-mono-label'>RESEND_API_KEY</code> /{' '}
                <code className='font-mono-label'>SMTP_USER</code> + Gmail App Password (<code className='font-mono-label'>SMTP_PASS</code>) in{' '}
                <code className='font-mono-label'>backend/.env</code> for automatic sending.
              </p>
            )}

            <div className='rounded border border-[#DCE4E0] bg-white p-2.5 font-mono-label text-xs break-all text-[#111C1A]'>
              {shareResult.consultUrl}
            </div>

            <div className='flex flex-wrap gap-2'>
              <button
                type='button'
                onClick={copyLink}
                className='rounded border border-[#0D5C54] bg-white px-3.5 py-2 text-xs font-semibold text-[#0D5C54] hover:bg-[#F8FAF9]'
              >
                Copy Invite Link
              </button>
              {shareResult.gmailComposeUrl && (
                <a
                  href={shareResult.gmailComposeUrl}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='rounded bg-[#0D5C54] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#09413B]'
                >
                  Send via Gmail Web ↗
                </a>
              )}
              {shareResult.mailtoUrl && (
                <a
                  href={shareResult.mailtoUrl}
                  className='rounded border border-[#DCE4E0] bg-white px-3.5 py-2 text-xs font-semibold text-[#111C1A] hover:border-[#0D5C54]'
                >
                  Open Mail App ↗
                </a>
              )}
              {shareResult.previewUrl && (
                <a
                  href={shareResult.previewUrl}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='rounded border border-[#DCE4E0] bg-white px-3.5 py-2 text-xs font-medium text-[#526360] hover:border-[#0D5C54]'
                >
                  Ethereal Preview ↗
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default ShareInviteModal
