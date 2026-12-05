import React from 'react'
import { Route, Routes } from 'react-router-dom'
import Home from './pages/Home'
import Doctors from './pages/Doctors'
import Login from './pages/Login'
import About from './pages/About'
import Contact from './pages/Contact'
import MyProfile from './pages/MyProfile'
import MyAppointment from './pages/MyAppointment'
import Appointment from './Appointment'
import SymptomTriage from './pages/SymptomTriage'
import ConsultationRoom from './pages/ConsultationRoom'
import CareGuide from './pages/CareGuide'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

const App = () => {
  return (
    <div className='min-h-screen flex flex-col bg-[#F8FAF9] text-[#111C1A]'>
      <ToastContainer position='top-right' autoClose={3000} />
      <Navbar />
      <main className='flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8'>
        <Routes>
          <Route path='/' element={<Home />} />
          <Route path='/doctors' element={<Doctors />} />
          <Route path='/doctors/:speciality' element={<Doctors />} />
          <Route path='/login' element={<Login />} />
          <Route path='/about' element={<About />} />
          <Route path='/contact' element={<Contact />} />
          <Route path='/my-profile' element={<MyProfile />} />
          <Route path='/my-appointments' element={<MyAppointment />} />
          <Route path='/appointment/:docId' element={<Appointment />} />
          <Route path='/triage' element={<SymptomTriage />} />
          <Route path='/consult/:appointmentId' element={<ConsultationRoom />} />
          <Route path='/care-guide' element={<CareGuide />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}

export default App
