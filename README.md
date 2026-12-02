# Epione — Healthcare & Doctor Appointment Platform

**Epione** is a full-stack healthcare booking platform featuring three dedicated role portals (**Patient**, **Doctor**, and **Admin**), atomic slot reservation locking to prevent double-booking, Razorpay online payment verification alongside cash checkout, Cloudinary doctor image hosting, and a custom **Clinical Teal (`#0D5C54`)** interface.

## Live Deployments

- **Patient Portal (Vercel):** [https://epione-frontend.vercel.app](https://epione-frontend.vercel.app)
- **Admin & Doctor Console (Vercel):** [https://epione-admin.vercel.app](https://epione-admin.vercel.app)
- **Express API Backend (Render):** [https://epione-doctor-appointment-booking.onrender.com](https://epione-doctor-appointment-booking.onrender.com)

## 🛠️ Tech Stack

- **Frontends (`frontend/`, `admin/`):** React, Vite, Tailwind CSS, Axios, React Toastify
- **Backend (`backend/`):** Node.js, Express 5, Mongoose, JWT Auth, Bcrypt, Multer, Cloudinary, Razorpay
- **Database:** MongoDB Atlas (`epione` database)

## Architecture & Setup

```text
Epione/
├── frontend/    # Patient booking portal (React + Vite)
├── admin/       # Admin & Doctor management console (React + Vite)
└── backend/     # Express REST API + MongoDB + Razorpay + Cloudinary
```

### Environment Variables
- **`backend/.env`**: `MONGODB_URI`, `CLOUDINARY_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_SECRET_KEY`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `CURRENCY`
- **`frontend/.env`**: `VITE_BACKEND_URL`, `VITE_RAZORPAY_KEY_ID`, `VITE_ADMIN_URL`
- **`admin/.env`**: `VITE_BACKEND_URL`, `VITE_CURRENCY`, `VITE_FRONTEND_URL`

## 🔑 Key Features

### 1. Three-Level Authentication

- **Patient Login**: 
  - Patients can sign up, log in, and book appointments with doctors.
  - Manage appointments (view, cancel, or reschedule).
  - Secure payment options available (cash or Razorpay).
  - User profile with editable information (name, email, address, gender, birthday, profile picture).

- **Doctor Login**:
  - Doctors can log in and manage appointments.
  - Dashboard displays earnings, number of patients, number of appointments, and latest bookings.
  - Update profile details (description, fees, address, availability status).
  - View appointment details (patient info, payment mode, appointment status).

- **Admin Login**:
  - Admins can create and manage doctor profiles.
  - Dashboard with analytics: total doctors, total appointments, total patients, and recent bookings.
  - Add new doctors (image, specialty, degree, experience, address, fees, etc.).
  - View and manage all appointments (cancel or mark as completed).

## 🏠 Home Page

- Features a user-friendly layout where users can:
  - **Search for doctors** based on specialties.
  - **View top doctors** and their profiles.
  - Explore additional sections: About Us, Delivery Information, Privacy Policy, and Get in Touch.
- **Footer** includes navigation links: Home, About Us, Delivery Info, Privacy Policy, Contact Us.

## 🩺 All Doctors Page

- Lists all available doctors.
- Users can **filter doctors by specialty**.
- Clicking on a doctor's profile redirects to the **Doctor Appointment Page**.

## 📄 About Page

- Provides information about **Epione’s vision** and mission.
- **Why Choose Us** section highlights:
  - **Efficiency**: Streamlined appointment process.
  - **Convenience**: Online booking and payment.
  - **Personalization**: Tailored experience based on user preferences.
- Footer section with additional links.

## 📞 Contact Page

- Contains **office address** and contact details.
- Section to explore job opportunities.
- Footer navigation links.

## 📅 Doctor Appointment Page

- Displays detailed information about the selected doctor:
  - **Profile picture, qualification, experience**, and a brief description.
  - **Appointment booking form**: Choose date, time, and payment method.
  - Payment options: **Cash or Razorpay**.
  - **Related doctors** section at the bottom.
- Users need to **create an account or log in** before booking an appointment.

## 👤 User Profile

- Accessible after login.
- Users can view and edit their profile:
  - **Upload profile picture**.
  - Update **name, email, address, gender, and birthday**.
- View list of upcoming and past appointments.
- **Logout** option available.

## 🗄️ Admin Panel

- **Dashboard**:
  - Displays statistics: **Number of doctors**, **appointments**, **patients**, and **latest bookings**.
  - Option to **cancel bookings** if needed.
- **Add Doctor**:
  - Form to add a new doctor profile (image, specialty, email, password, degree, address, experience, fees, description).
- **Doctor List**:
  - View all registered doctors with options to edit or delete profiles.
- **Appointments**:
  - List of all appointments including patient name, age, date, time, doctor name, fees.
  - Admin actions: **Cancel** or **Mark as Completed**.

## 🩺 Doctor Dashboard

- **Earnings Overview**:
  - Total earnings from completed appointments.
- **Appointments List**:
  - View detailed list of patient appointments (name, age, date, time, payment mode, status).
  - Actions: **Mark appointment as completed** or **Cancel appointment**.
- **Profile Management**:
  - Doctors can update their **profile information**, including description, fees, address, and availability status.

## 💳 Payment Integration

- Supports multiple payment methods:
  - **Cash Payment**
  - **Razorpay Integration**
- Ensures a secure and smooth payment experience for users.
---
