import hero_clinic from './hero_clinic.jpg'
import about_clinic from './about_clinic.jpg'
import contact_clinic from './contact_clinic.jpg'
import profile_pic from './profile_pic.png'
import logo from './logo.svg'
import dropdown_icon from './dropdown_icon.svg'
import menu_icon from './menu_icon.svg'
import cross_icon from './cross_icon.png'
import chats_icon from './chats_icon.svg'
import verified_icon from './verified_icon.svg'
import arrow_icon from './arrow_icon.svg'
import info_icon from './info_icon.svg'
import upload_icon from './upload_icon.png'
import stripe_logo from './stripe_logo.png'
import razorpay_logo from './razorpay_logo.png'
import doc1 from './doc1.png'
import doc2 from './doc2.png'
import doc3 from './doc3.png'
import doc4 from './doc4.png'
import doc5 from './doc5.png'
import doc6 from './doc6.png'
import doc7 from './doc7.png'
import doc8 from './doc8.png'
import doc9 from './doc9.png'
import doc10 from './doc10.png'
import doc11 from './doc11.png'
import doc12 from './doc12.png'
import doc13 from './doc13.png'
import doc14 from './doc14.png'
import doc15 from './doc15.png'
import Dermatologist from './Dermatologist.svg'
import Gastroenterologist from './Gastroenterologist.svg'
import General_physician from './General_physician.svg'
import Gynecologist from './Gynecologist.svg'
import Neurologist from './Neurologist.svg'
import Pediatricians from './Pediatricians.svg'

export const assets = {
  hero_clinic,
  about_clinic,
  contact_clinic,
  logo,
  chats_icon,
  verified_icon,
  info_icon,
  profile_pic,
  arrow_icon,
  menu_icon,
  cross_icon,
  dropdown_icon,
  upload_icon,
  stripe_logo,
  razorpay_logo,
}

export const specialityData = [
  {
    speciality: 'General physician',
    subtitle: 'Primary care & chronic management',
    image: General_physician,
  },
  {
    speciality: 'Gynecologist',
    subtitle: 'Maternal & reproductive wellness',
    image: Gynecologist,
  },
  {
    speciality: 'Dermatologist',
    subtitle: 'Skin, hair & clinical dermatology',
    image: Dermatologist,
  },
  {
    speciality: 'Pediatricians',
    subtitle: 'Infant & adolescent care',
    image: Pediatricians,
  },
  {
    speciality: 'Neurologist',
    subtitle: 'Brain, spine & nerve care',
    image: Neurologist,
  },
  {
    speciality: 'Gastroenterologist',
    subtitle: 'Digestive & hepatology care',
    image: Gastroenterologist,
  },
]

export const doctors = [
  {
    _id: 'doc1',
    name: 'Dr. Arvind Subramanian',
    image: doc1,
    speciality: 'General physician',
    degree: 'MBBS, MD (Internal Medicine)',
    experience: '8 Years',
    about:
      'Focuses on preventive primary care, diabetes and hypertension management, and evidence-based diagnostics.',
    fees: 600,
    address: { line1: '14th Main, Indiranagar', line2: 'Bengaluru, Karnataka' },
  },
  {
    _id: 'doc2',
    name: 'Dr. Kavya Deshmukh',
    image: doc2,
    speciality: 'Gynecologist',
    degree: 'MBBS, MS (OBG)',
    experience: '6 Years',
    about:
      'Specializes in prenatal counseling, minimally invasive gynecology, and adolescent reproductive health.',
    fees: 750,
    address: { line1: 'Banjara Hills, Road No. 12', line2: 'Hyderabad, Telangana' },
  },
  {
    _id: 'doc3',
    name: 'Dr. Rohan Kulkarni',
    image: doc3,
    speciality: 'Dermatologist',
    degree: 'MBBS, MD (DVL)',
    experience: '5 Years',
    about:
      'Treats inflammatory skin conditions, acne scarring, and clinical trichology using modern dermoscopy.',
    fees: 650,
    address: { line1: 'Koramangala 4th Block', line2: 'Bengaluru, Karnataka' },
  },
  {
    _id: 'doc4',
    name: 'Dr. Siddharth Nair',
    image: doc4,
    speciality: 'Pediatricians',
    degree: 'MBBS, MD (Pediatrics)',
    experience: '7 Years',
    about:
      'Provides immunization clinics, developmental tracking, and acute pediatric outpatient care.',
    fees: 550,
    address: { line1: 'Air Bypass Road', line2: 'Tirupati, Andhra Pradesh' },
  },
  {
    _id: 'doc5',
    name: 'Dr. Nandini Iyer',
    image: doc5,
    speciality: 'Neurologist',
    degree: 'MBBS, DM (Neurology)',
    experience: '9 Years',
    about:
      'Specializes in migraine clinics, epilepsy evaluation, and outpatient neuro-rehabilitation planning.',
    fees: 900,
    address: { line1: 'Jubilee Hills Check Post', line2: 'Hyderabad, Telangana' },
  },
  {
    _id: 'doc6',
    name: 'Dr. Vikramaditya Rao',
    image: doc6,
    speciality: 'Gastroenterologist',
    degree: 'MBBS, DM (Gastro)',
    experience: '10 Years',
    about:
      'Experienced in diagnostic endoscopy, liver wellness clinics, and inflammatory bowel management.',
    fees: 850,
    address: { line1: 'Adyar Main Road', line2: 'Chennai, Tamil Nadu' },
  },
  {
    _id: 'doc7',
    name: 'Dr. Pranav Joshi',
    image: doc7,
    speciality: 'General physician',
    degree: 'MBBS, DNB',
    experience: '4 Years',
    about:
      'Delivers comprehensive family consultations, infectious fever workups, and preventive screenings.',
    fees: 500,
    address: { line1: 'KT Road', line2: 'Tirupati, Andhra Pradesh' },
  },
  {
    _id: 'doc8',
    name: 'Dr. Harishankar Menon',
    image: doc8,
    speciality: 'Gynecologist',
    degree: 'MBBS, DGO',
    experience: '6 Years',
    about:
      'Dedicated to patient-centered antenatal guidance and routine preventive gynecological care.',
    fees: 700,
    address: { line1: 'MG Road', line2: 'Kochi, Kerala' },
  },
  {
    _id: 'doc9',
    name: 'Dr. Sneha Chatterjee',
    image: doc9,
    speciality: 'Dermatologist',
    degree: 'MBBS, DDVL',
    experience: '4 Years',
    about:
      'Focused on pediatric dermatology, eczema management, and evidence-backed skincare protocols.',
    fees: 600,
    address: { line1: 'Salt Lake Sector II', line2: 'Kolkata, West Bengal' },
  },
  {
    _id: 'doc10',
    name: 'Dr. Aditya Verma',
    image: doc10,
    speciality: 'Pediatricians',
    degree: 'MBBS, DCH',
    experience: '5 Years',
    about:
      'Focuses on newborn follow-ups, childhood nutrition, and respiratory care.',
    fees: 550,
    address: { line1: 'Gomti Nagar', line2: 'Lucknow, Uttar Pradesh' },
  },
  {
    _id: 'doc11',
    name: 'Dr. Meenakshi Sundaram',
    image: doc11,
    speciality: 'Neurologist',
    degree: 'MBBS, DM (Neurology)',
    experience: '8 Years',
    about:
      'Manages movement disorders, peripheral neuropathies, and preventive stroke counseling.',
    fees: 900,
    address: { line1: 'RS Puram', line2: 'Coimbatore, Tamil Nadu' },
  },
  {
    _id: 'doc12',
    name: 'Dr. Karthikeyan Reddy',
    image: doc12,
    speciality: 'Neurologist',
    degree: 'MBBS, MD, DM',
    experience: '11 Years',
    about:
      'Senior consultant for sleep disorders, chronic headaches, and neuro-imaging triage.',
    fees: 950,
    address: { line1: 'Madhapur', line2: 'Hyderabad, Telangana' },
  },
  {
    _id: 'doc13',
    name: 'Dr. Divya Sharma',
    image: doc13,
    speciality: 'General physician',
    degree: 'MBBS, MD',
    experience: '5 Years',
    about:
      'Combines lifestyle medicine with routine metabolic screening for working adults.',
    fees: 500,
    address: { line1: 'HSR Layout Sector 2', line2: 'Bengaluru, Karnataka' },
  },
  {
    _id: 'doc14',
    name: 'Dr. Nikhil Bansal',
    image: doc14,
    speciality: 'Gynecologist',
    degree: 'MBBS, MS',
    experience: '7 Years',
    about:
      'Focused on high-risk pregnancy follow-up and reproductive endocrinology.',
    fees: 750,
    address: { line1: 'Malviya Nagar', line2: 'Jaipur, Rajasthan' },
  },
  {
    _id: 'doc15',
    name: 'Dr. Anjali Nambiar',
    image: doc15,
    speciality: 'Dermatologist',
    degree: 'MBBS, MD',
    experience: '6 Years',
    about:
      'Treats chronic psoriasis, pigmentary disorders, and clinical allergy testing.',
    fees: 650,
    address: { line1: 'Jayanagar 4th Block', line2: 'Bengaluru, Karnataka' },
  },
]
