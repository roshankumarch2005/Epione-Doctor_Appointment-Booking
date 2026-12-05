# Epione Health - Teleconsultation & Appointment Platform

Epione is a full-stack healthcare appointment and teleconsultation platform with separate portals for **Patients**, **Doctors**, and **Admins**. It covers slot reservation locking, Razorpay and cash payments, real-time consultation chat and WebRTC video rooms, live clinical note drafting, symptom triage, and a daily wellness and chronic-care guide.

## Live Deployments

- **Patient Portal (Vercel):** [https://epione-frontend.vercel.app](https://epione-frontend.vercel.app)
- **Admin & Doctor Console (Vercel):** [https://epione-admin.vercel.app](https://epione-admin.vercel.app)
- **Express API & Socket.IO Backend (Render):** [https://epione-doctor-appointment-booking.onrender.com](https://epione-doctor-appointment-booking.onrender.com)

## Tech Stack

- **Frontends (`frontend/`, `admin/`):** React 19, Vite, Tailwind CSS, Axios, Socket.IO Client, React Toastify
- **Backend (`backend/`):** Node.js, Express 5, Mongoose, Socket.IO, JWT, Bcrypt, Multer, Nodemailer, Cloudinary, Razorpay
- **Database:** MongoDB Atlas (`epione`)

## Repository Structure

```text
Epione/
├── frontend/    # Patient portal (booking, triage, care guide, consultation room, Vercel /api relay)
├── admin/       # Admin & Doctor portal (analytics, doctor management, doctor consult & scribe room)
└── backend/     # Express REST API, Socket.IO server, MongoDB models, mail & AI helpers
```

## Environment Variables

### `backend/.env`
- **Core:** `PORT`, `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CURRENCY`
- **Media & Payments:** `CLOUDINARY_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_SECRET_KEY`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`
- **Email Invites:** `SMTP_USER`, `SMTP_PASS` (uses direct Nodemailer locally, or signs requests to the Vercel HTTPS relay when running on Render)
- **Optional LLM Inference:** `GROQ_API_KEY` or `GEMINI_API_KEY` (falls back to keyword rules when unset)
- **Optional WebRTC TURN Relay:** `METERED_APP_NAME`, `METERED_API_KEY` (or `TURN_URLS`, `TURN_USERNAME`, `TURN_CREDENTIAL`)
- **Optional URLs:** `FRONTEND_URL`, `MAIL_RELAY_URL`, `MAIL_RELAY_SECRET`

### `frontend/.env`
- `VITE_BACKEND_URL`, `VITE_RAZORPAY_KEY_ID`, `VITE_ADMIN_URL`
- **Vercel serverless relay (`epione-frontend`):** `SMTP_USER`, `SMTP_PASS`

### `admin/.env`
- `VITE_BACKEND_URL`, `VITE_CURRENCY`, `VITE_FRONTEND_URL`

## Key Features

### 1. Appointment Booking & Payments
- Patients can filter specialists across 6 departments, inspect available date/time slots, and book either **In-Person** or **Video Consult** visits.
- Unpaid video bookings hold the slot briefly to prevent double-booking during Razorpay checkout, syncing availability updates over Socket.IO.
- Supports **My Appointments** management (view status, reschedule, cancel, download `.ics` calendar file, or pay online via Razorpay).

### 2. Teleconsultation Room & Live Queue
- Dedicated rooms for both patient (`/consult/:id`) and clinician (`/doctor-consult/:id`) connected via Socket.IO.
- **Virtual OPD Queue:** Patients can check in to the waiting room to see queue position and estimated wait time; doctors admit patients into the active call.
- **Real-Time Chat & Attachments:** Exchange messages and upload lab reports or photos (stored on Cloudinary) with instant Socket.IO sync.
- **WebRTC Video & Audio:** Peer-to-peer video panel with local camera test preview, mic/camera toggles, front/back camera switching, fullscreen mode, incoming-call accept banner, and dynamic `/ice-servers` config.
- **Email Call Invite Sharing:** Generate scoped 24-hour consultation invite links and email them via Nodemailer or Vercel HTTPS relay (`/api/relay-email`), alongside one-click copy and Gmail compose links.

### 3. Clinical Notes, Triage & Care Guide
- **Symptom Triage (`/triage`):** Evaluates patient-reported symptoms, flags urgent warning terms, recommends a matching specialty, and lists available doctors with upcoming slots (uses Groq/Gemini tool calling when an API key is configured, or rule-based matching otherwise).
- **Doctor Live Scribe & SOAP/Rx (`/doctor-consult/:id`):** Web Speech voice capture or manual dialogue logging, longitudinal summary from prior visits, editable SOAP notes and prescription list published directly to the patient room (`Summary & Rx`), and printable records.
- **Care Guide (`/care-guide`):** Organized daily health routines (hydration, sleep, yoga/pranayama, meals), condition-specific schedules (diabetes/sugar, blood pressure, cholesterol, acidity, migraine, PCOS), and age-group health guides with local habit checklist tracking.

### 4. Role Portals & Admin Tools
- **Patient Portal:** Browse doctors, book/manage visits, run triage, read the care guide, and join consultations.
- **Doctor Console:** View schedule and earnings, open patient consult rooms, admit patients, draft SOAP/Rx summaries, and update fee/availability settings.
- **Admin Console:** Add/remove doctors, view platform stats, inspect all appointments, and reset or assign doctor login passwords from the Doctors List.
