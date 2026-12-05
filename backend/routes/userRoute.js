import express from 'express';
import { registerUser, loginUser, getProfile, updateProfile, bookAppointment, listAppointment, cancelAppointment, paymentRazorpay, verifyRazorpay } from '../controllers/userController.js';
import {
  triageSymptoms,
  rescheduleAppointment,
  razorpayWebhook,
  getPatientAppointmentDetail,
  enterWaitingRoom,
  postPatientMessage,
  shareConsultationByPatient,
  getIceServers,
} from '../controllers/consultController.js';
import authUser from '../middlewares/authUser.js';
import authConsultAccess from '../middlewares/authConsultAccess.js';
import upload from '../middlewares/multer.js';

const userRouter = express.Router();

userRouter.post("/register", registerUser)
userRouter.post("/login", loginUser)
userRouter.get("/get-profile", authUser, getProfile)
userRouter.post("/update-profile", upload.single('image'), authUser, updateProfile)
userRouter.post("/book-appointment", authUser, bookAppointment)
userRouter.post("/reschedule-appointment", authUser, rescheduleAppointment)
userRouter.get("/appointments", authUser, listAppointment)
userRouter.get("/appointment/:id", authConsultAccess, getPatientAppointmentDetail)
userRouter.post("/appointment/:id/queue-enter", authConsultAccess, enterWaitingRoom)
userRouter.post("/appointment/:id/message", authConsultAccess, upload.single('file'), postPatientMessage)
userRouter.post("/appointment/:id/share-email", authUser, shareConsultationByPatient)
userRouter.post("/cancel-appointment", authUser, cancelAppointment)
userRouter.post("/payment-razorpay", authUser, paymentRazorpay)
userRouter.post("/verifyRazorpay", authUser, verifyRazorpay)
userRouter.post("/razorpay-webhook", razorpayWebhook)
userRouter.post("/triage", triageSymptoms)
userRouter.get("/ice-servers", getIceServers)


 




export default userRouter;