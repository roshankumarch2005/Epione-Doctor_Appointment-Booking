import React from 'react'
import { Link } from 'react-router-dom'
import { assets } from '../assets/assets'

const Footer = () => {
  return (
    <footer className='mt-16 border-t border-[#DCE4E0] bg-white text-[#526360]'>
      <div className='max-w-6xl mx-auto px-4 sm:px-8 py-12'>
        <div className='grid md:grid-cols-[2.2fr_1fr_1fr] gap-10 text-sm'>
          <div>
            <img className='h-8' src={assets.logo} alt='Epione Health logo' />
            <p className='mt-4 max-w-md leading-relaxed text-[#526360]'>
              Epione Health streamlines outpatient scheduling across patients,
              clinicians, and clinic administrators with atomic slot locking and
              integrated Razorpay checkout.
            </p>
          </div>

          <div>
            <p className='text-sm font-semibold text-[#111C1A] mb-3'>
              Navigation
            </p>
            <ul className='flex flex-col gap-2'>
              <li>
                <Link to='/' className='hover:text-[#0D5C54]'>
                  Home
                </Link>
              </li>
              <li>
                <Link to='/doctors' className='hover:text-[#0D5C54]'>
                  Find Doctors
                </Link>
              </li>
              <li>
                <Link to='/about' className='hover:text-[#0D5C54]'>
                  About Us
                </Link>
              </li>
              <li>
                <Link to='/contact' className='hover:text-[#0D5C54]'>
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className='text-sm font-semibold text-[#111C1A] mb-3'>
              Patient Desk
            </p>
            <ul className='flex flex-col gap-2'>
              <li>+91-90000-90000</li>
              <li>customersupport@epione.in</li>
              <li>Tirupati, Andhra Pradesh</li>
            </ul>
          </div>
        </div>

        <hr className='my-8 border-[#E8EEEC]' />
        <p className='text-xs text-[#6E7F7C]'>
          © {new Date().getFullYear()} Epione Health · Built by Roshan Kumar
          Chellagonda
        </p>
      </div>
    </footer>
  )
}

export default Footer
