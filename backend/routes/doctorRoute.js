import express from 'express';
import { loginDoctor, appointmentsDoctor, appointmentCancel, doctorList, appointmentComplete, doctorDashboard, doctorProfile, updateDoctorProfile, changeAvailability } from '../controllers/doctorController.js';
import {
  getDoctorAppointmentDetail,
  admitPatientToCall,
  postDoctorMessage,
  analyzeLiveScribe,
  finalizeConsultation,
  shareConsultationByDoctor,
  getIceServers,
} from '../controllers/consultController.js';
import authDoctor from '../middlewares/authDoctor.js';
import upload from '../middlewares/multer.js';

const doctorRouter = express.Router();

doctorRouter.post("/login", loginDoctor)
doctorRouter.post("/cancel-appointment", authDoctor, appointmentCancel)
doctorRouter.get("/appointments", authDoctor, appointmentsDoctor)
doctorRouter.get("/appointment/:id", authDoctor, getDoctorAppointmentDetail)
doctorRouter.post("/appointment/:id/admit", authDoctor, admitPatientToCall)
doctorRouter.post("/appointment/:id/message", authDoctor, upload.single('file'), postDoctorMessage)
doctorRouter.post("/appointment/:id/scribe/analyze", authDoctor, analyzeLiveScribe)
doctorRouter.post("/appointment/:id/finalize-consult", authDoctor, finalizeConsultation)
doctorRouter.post("/appointment/:id/share-email", authDoctor, shareConsultationByDoctor)
doctorRouter.get("/ice-servers", getIceServers)
doctorRouter.get("/list", doctorList)
doctorRouter.post("/change-availability", authDoctor, changeAvailability)
doctorRouter.post("/complete-appointment", authDoctor, appointmentComplete)
doctorRouter.get("/dashboard", authDoctor, doctorDashboard)
doctorRouter.get("/profile", authDoctor, doctorProfile)
doctorRouter.post("/update-profile", authDoctor, updateDoctorProfile)

export default doctorRouter;