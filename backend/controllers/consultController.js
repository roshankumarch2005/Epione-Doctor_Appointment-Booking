import crypto from "crypto";
import fs from "fs/promises";
import jwt from "jsonwebtoken";
import validator from "validator";
import { v2 as cloudinary } from "cloudinary";
import appointmentModel from "../models/appointmentModel.js";
import doctorModel from "../models/doctorModel.js";
import {
  distillSoapAndPrescription,
  extractLiveScribeInsights,
  runSymptomTriage,
  summarizePatientHistory,
} from "../services/clinicalAiService.js";
import {
  computeNextOpenSlots,
  releaseExpiredHolds,
} from "../services/slotHoldService.js";
import {
  emitSlotUpdate,
  emitToAppointment,
} from "../realtime/socketServer.js";
import { sendConsultationInviteEmail } from "../services/emailService.js";

const SLOT_DATE_REGEX = /^\d{1,2}_\d{1,2}_\d{4}$/;
const FOLLOWUP_WINDOW_MS = 48 * 60 * 60 * 1000;

async function cleanupTempFile(filePath) {
  if (!filePath) return;
  try {
    await fs.unlink(filePath);
  } catch {
    // Ignore cleanup errors for missing temp files
  }
}

function isChatLocked(appt) {
  if (appt.cancelled) return true;
  if (!appt.isCompleted) return false;
  const completedAt =
    appt.clinicalSummary?.generatedAt || appt.callMeta?.endedAt;
  if (!completedAt) return false;
  return Date.now() - completedAt > FOLLOWUP_WINDOW_MS;
}

async function loadAuthorizedAppointment({
  appointmentId,
  actorRole,
  actorId,
  inviteAccess = null,
}) {
  const appt = await appointmentModel.findById(appointmentId);
  if (!appt) {
    return { errorStatus: 404, message: "Appointment not found" };
  }

  if (
    actorRole === "user" &&
    inviteAccess?.appointmentId &&
    inviteAccess.appointmentId === appointmentId?.toString()
  ) {
    return { appt };
  }

  const allowed =
    actorRole === "user"
      ? appt.userId === actorId?.toString()
      : appt.docId === actorId?.toString();

  if (!allowed) {
    return { errorStatus: 403, message: "Unauthorized consultation access" };
  }
  return { appt };
}

/**
 * AI Symptom Triage grounded via tool calling against live MongoDB doctor availability.
 */
export const triageSymptoms = async (req, res) => {
  try {
    await releaseExpiredHolds();
    const { symptoms, maxFees } = req.body;

    if (!symptoms || !symptoms.trim()) {
      return res.json({
        success: false,
        message: "Please describe your symptoms to run clinical triage.",
      });
    }

    const searchDoctorsFn = async ({ speciality, maxFees: feeCap }) => {
      const baseQuery = { available: true };
      if (speciality) baseQuery.speciality = speciality;
      if (feeCap && Number(feeCap) > 0) {
        baseQuery.fees = { $lte: Number(feeCap) };
      }

      let docs = await doctorModel
        .find(baseQuery)
        .select("-password -email")
        .limit(4);

      if (!docs.length) {
        docs = await doctorModel
          .find({ available: true })
          .select("-password -email")
          .limit(4);
      }

      return docs.map((doc) => ({
        _id: doc._id,
        name: doc.name,
        speciality: doc.speciality,
        degree: doc.degree,
        experience: doc.experience,
        fees: doc.fees,
        image: doc.image,
        address: doc.address,
        nextSlots: computeNextOpenSlots(doc, 4, 4),
      }));
    };

    const result = await runSymptomTriage({
      symptomsText: symptoms.trim(),
      maxFees: maxFees ? Number(maxFees) : null,
      searchDoctorsFn,
    });

    res.json({ success: true, triage: result });
  } catch (error) {
    console.error("Triage Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Atomically reschedules an active appointment to a new slot date & time without double booking.
 */
export const rescheduleAppointment = async (req, res) => {
  try {
    await releaseExpiredHolds();
    const userId = req.userId || req.body.userId;
    const { appointmentId, slotDate: newSlotDate, slotTime: newSlotTime } = req.body;

    if (!appointmentId || !newSlotDate || !newSlotTime) {
      return res.json({ success: false, message: "Missing reschedule details" });
    }
    if (!SLOT_DATE_REGEX.test(newSlotDate)) {
      return res.json({ success: false, message: "Invalid slot date format" });
    }

    const { appt, errorStatus, message } = await loadAuthorizedAppointment({
      appointmentId,
      actorRole: "user",
      actorId: userId,
    });
    if (!appt) {
      return res.status(errorStatus).json({ success: false, message });
    }
    if (appt.cancelled || appt.isCompleted) {
      return res.json({
        success: false,
        message: "Completed or cancelled appointments cannot be rescheduled",
      });
    }
    if (appt.slotDate === newSlotDate && appt.slotTime === newSlotTime) {
      return res.json({ success: false, message: "Please select a different slot" });
    }

    const reserved = await doctorModel.findOneAndUpdate(
      {
        _id: appt.docId,
        available: true,
        [`slots_booked.${newSlotDate}`]: { $ne: newSlotTime },
      },
      { $push: { [`slots_booked.${newSlotDate}`]: newSlotTime } },
      { new: true },
    );

    if (!reserved) {
      return res.json({ success: false, message: "Selected slot is no longer available" });
    }

    const oldDate = appt.slotDate;
    const oldTime = appt.slotTime;

    try {
      appt.slotDate = newSlotDate;
      appt.slotTime = newSlotTime;
      appt.queueStatus = "scheduled";
      await appt.save();
    } catch (err) {
      await doctorModel.findByIdAndUpdate(appt.docId, {
        $pull: { [`slots_booked.${newSlotDate}`]: newSlotTime },
      });
      throw err;
    }

    await doctorModel.findByIdAndUpdate(appt.docId, {
      $pull: { [`slots_booked.${oldDate}`]: oldTime },
    });

    emitSlotUpdate(appt.docId, {
      docId: appt.docId,
      slotDate: oldDate,
      slotTime: oldTime,
      action: "released",
    });
    emitSlotUpdate(appt.docId, {
      docId: appt.docId,
      slotDate: newSlotDate,
      slotTime: newSlotTime,
      action: "booked",
    });

    res.json({
      success: true,
      message: "Appointment Rescheduled",
      appointment: appt,
    });
  } catch (error) {
    console.error("Reschedule Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * HMAC-SHA256 verified Razorpay webhook for idempotent server-side payment confirmation.
 */
export const razorpayWebhook = async (req, res) => {
  try {
    const signature = req.headers["x-razorpay-signature"];
    const secret =
      process.env.RAZORPAY_WEBHOOK_SECRET || process.env.RAZORPAY_KEY_SECRET;

    if (!signature || !secret || !req.rawBody) {
      return res.status(400).json({ success: false, message: "Invalid webhook payload" });
    }

    const expected = crypto
      .createHmac("sha256", secret)
      .update(req.rawBody)
      .digest("hex");

    const sigBuf = Buffer.from(signature, "utf8");
    const expBuf = Buffer.from(expected, "utf8");
    if (
      sigBuf.length !== expBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expBuf)
    ) {
      return res.status(401).json({ success: false, message: "Invalid signature" });
    }

    const event = req.body?.event;
    if (event === "payment.captured" || event === "order.paid") {
      const paymentEntity = req.body?.payload?.payment?.entity;
      const orderEntity = req.body?.payload?.order?.entity;
      const appointmentId =
        orderEntity?.receipt || paymentEntity?.notes?.appointmentId;

      if (appointmentId) {
        const updated = await appointmentModel.findOneAndUpdate(
          { _id: appointmentId, cancelled: false },
          { payment: true, paymentStatus: "paid", holdExpiresAt: null },
          { new: true },
        );
        if (updated) {
          emitToAppointment(appointmentId, "payment:updated", {
            payment: true,
            paymentStatus: "paid",
          });
        }
      }
    }

    res.json({ received: true });
  } catch (error) {
    console.error("Webhook Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getPatientAppointmentDetail = async (req, res) => {
  try {
    await releaseExpiredHolds();
    const userId = req.userId || req.body?.userId;
    const { appt, errorStatus, message } = await loadAuthorizedAppointment({
      appointmentId: req.params.id,
      actorRole: "user",
      actorId: userId,
      inviteAccess: req.inviteAccess,
    });
    if (!appt) {
      return res.status(errorStatus).json({ success: false, message });
    }

    const sameDayQueue = await appointmentModel
      .find({
        docId: appt.docId,
        slotDate: appt.slotDate,
        cancelled: false,
        isCompleted: false,
        queueStatus: { $in: ["waiting", "in-call", "scheduled"] },
      })
      .select("_id date queueStatus")
      .sort({ date: 1 });

    const myIdx = sameDayQueue.findIndex(
      (item) => item._id.toString() === appt._id.toString(),
    );
    const patientsAhead = myIdx > 0 ? myIdx : 0;

    res.json({
      success: true,
      appointment: appt,
      queueInfo: {
        patientsAhead,
        estimatedWaitMin: patientsAhead * 12,
      },
      chatLocked: isChatLocked(appt),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const enterWaitingRoom = async (req, res) => {
  try {
    const userId = req.userId || req.body?.userId;
    const { appt, errorStatus, message } = await loadAuthorizedAppointment({
      appointmentId: req.params.id,
      actorRole: "user",
      actorId: userId,
      inviteAccess: req.inviteAccess,
    });
    if (!appt) {
      return res.status(errorStatus).json({ success: false, message });
    }
    if (appt.cancelled || appt.isCompleted) {
      return res.json({
        success: false,
        message: "Cannot enter lobby for a completed or cancelled appointment",
      });
    }

    if (appt.queueStatus === "scheduled") {
      appt.queueStatus = "waiting";
      await appt.save();
    }

    emitToAppointment(appt._id.toString(), "consult:state", {
      queueStatus: appt.queueStatus,
    });

    res.json({ success: true, queueStatus: appt.queueStatus });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

async function handleMessagePost({ req, res, actorRole }) {
  const file = req.file;
  try {
    const actorId =
      actorRole === "user"
        ? req.userId || req.body?.userId
        : req.user?.id;

    const { appt, errorStatus, message } = await loadAuthorizedAppointment({
      appointmentId: req.params.id,
      actorRole,
      actorId,
      inviteAccess: actorRole === "user" ? req.inviteAccess : null,
    });
    if (!appt) {
      return res.status(errorStatus).json({ success: false, message });
    }
    if (isChatLocked(appt)) {
      return res.json({
        success: false,
        message:
          "Consultation follow-up chat is read-only (48h post-visit window closed or cancelled).",
      });
    }

    const text = (req.body.text || "").trim();
    if (!text && !file) {
      return res.json({
        success: false,
        message: "Enter a message or attach a clinical image/report.",
      });
    }

    let attachmentUrl = "";
    if (file) {
      const uploaded = await cloudinary.uploader.upload(file.path, {
        resource_type: "auto",
      });
      attachmentUrl = uploaded.secure_url;
    }

    const msg = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      senderRole: actorRole,
      senderName:
        actorRole === "user"
          ? appt.userData?.name || "Patient"
          : appt.docData?.name || "Doctor",
      text,
      attachmentUrl,
      createdAt: Date.now(),
    };

    appt.messages.push(msg);
    await appt.save();

    emitToAppointment(appt._id.toString(), "chat:message", msg);
    res.json({ success: true, messageItem: msg });
  } catch (error) {
    console.error("Message Error:", error);
    res.status(500).json({ success: false, message: error.message });
  } finally {
    await cleanupTempFile(file?.path);
  }
}

export const postPatientMessage = (req, res) =>
  handleMessagePost({ req, res, actorRole: "user" });

export const postDoctorMessage = (req, res) =>
  handleMessagePost({ req, res, actorRole: "doctor" });

export const getDoctorAppointmentDetail = async (req, res) => {
  try {
    const docId = req.user.id;
    const { appt, errorStatus, message } = await loadAuthorizedAppointment({
      appointmentId: req.params.id,
      actorRole: "doctor",
      actorId: docId,
    });
    if (!appt) {
      return res.status(errorStatus).json({ success: false, message });
    }

    const pastVisits = await appointmentModel
      .find({
        userId: appt.userId,
        _id: { $ne: appt._id },
        cancelled: false,
      })
      .sort({ date: -1 })
      .limit(5);

    const longitudinalBrief = await summarizePatientHistory({
      pastAppointments: pastVisits,
    });

    res.json({
      success: true,
      appointment: appt,
      longitudinalBrief,
      chatLocked: isChatLocked(appt),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const admitPatientToCall = async (req, res) => {
  try {
    const docId = req.user.id;
    const { appt, errorStatus, message } = await loadAuthorizedAppointment({
      appointmentId: req.params.id,
      actorRole: "doctor",
      actorId: docId,
    });
    if (!appt) {
      return res.status(errorStatus).json({ success: false, message });
    }
    if (appt.cancelled || appt.isCompleted) {
      return res.json({
        success: false,
        message: "Appointment is already cancelled or completed.",
      });
    }

    appt.queueStatus = "in-call";
    appt.callMeta = {
      ...(appt.callMeta || {}),
      startedAt: appt.callMeta?.startedAt || Date.now(),
    };
    await appt.save();

    emitToAppointment(appt._id.toString(), "consult:state", {
      queueStatus: appt.queueStatus,
      callMeta: appt.callMeta,
    });

    res.json({
      success: true,
      queueStatus: appt.queueStatus,
      callMeta: appt.callMeta,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const analyzeLiveScribe = async (req, res) => {
  try {
    const docId = req.user.id;
    const { appt, errorStatus, message } = await loadAuthorizedAppointment({
      appointmentId: req.params.id,
      actorRole: "doctor",
      actorId: docId,
    });
    if (!appt) {
      return res.status(errorStatus).json({ success: false, message });
    }

    const { chunk } = req.body;
    if (chunk?.text?.trim()) {
      appt.transcript.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        speaker: chunk.speaker || "Doctor",
        text: chunk.text.trim(),
        timestamp: Date.now(),
      });
      await appt.save();
    }

    const insights = await extractLiveScribeInsights({
      transcriptLines: appt.transcript,
    });

    emitToAppointment(appt._id.toString(), "scribe:updated", {
      transcript: appt.transcript,
      insights,
    });

    res.json({ success: true, transcript: appt.transcript, insights });
  } catch (error) {
    console.error("Scribe Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const finalizeConsultation = async (req, res) => {
  try {
    const docId = req.user.id;
    const { appt, errorStatus, message } = await loadAuthorizedAppointment({
      appointmentId: req.params.id,
      actorRole: "doctor",
      actorId: docId,
    });
    if (!appt) {
      return res.status(errorStatus).json({ success: false, message });
    }

    const { doctorNotes = "", customSummary = null, saveOnlyDraft = false } = req.body;

    let clinicalSummary;
    if (customSummary?.soap) {
      clinicalSummary = {
        ...customSummary,
        doctorNotes,
        generatedAt: Date.now(),
      };
    } else {
      const distilled = await distillSoapAndPrescription({
        transcriptLines: appt.transcript,
        doctorNotes,
        patientInfo: appt.userData,
        doctorInfo: appt.docData,
      });
      clinicalSummary = {
        ...distilled,
        doctorNotes,
        generatedAt: Date.now(),
      };
    }

    appt.clinicalSummary = clinicalSummary;

    if (!saveOnlyDraft) {
      const endedAt = Date.now();
      const startedAt = appt.callMeta?.startedAt || endedAt;
      appt.isCompleted = true;
      appt.queueStatus = "completed";
      appt.callMeta = {
        startedAt,
        endedAt,
        durationSec: Math.max(0, Math.round((endedAt - startedAt) / 1000)),
      };
    }

    await appt.save();

    emitToAppointment(appt._id.toString(), "consult:state", {
      queueStatus: appt.queueStatus,
      isCompleted: appt.isCompleted,
      clinicalSummary: appt.clinicalSummary,
      callMeta: appt.callMeta,
    });

    res.json({
      success: true,
      message: saveOnlyDraft
        ? "SOAP draft generated for review"
        : "Consultation finalized & prescription sent",
      appointment: appt,
    });
  } catch (error) {
    console.error("Finalize Consult Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

async function shareConsultationEmail({ req, res, actorRole }) {
  try {
    const actorId =
      actorRole === "user" ? req.userId || req.body?.userId : req.user?.id;

    const { appt, errorStatus, message } = await loadAuthorizedAppointment({
      appointmentId: req.params.id,
      actorRole,
      actorId,
    });
    if (!appt) {
      return res.status(errorStatus).json({ success: false, message });
    }
    if (appt.cancelled) {
      return res.json({
        success: false,
        message: "Cannot share link for a cancelled appointment",
      });
    }

    const rawEmail = (req.body?.recipientEmail || appt.userData?.email || "").trim();
    if (!rawEmail || !validator.isEmail(rawEmail)) {
      return res.json({
        success: false,
        message: "Please provide a valid recipient email address",
      });
    }

    const inviteToken = jwt.sign(
      { appointmentId: appt._id.toString(), purpose: "consult-invite" },
      process.env.JWT_SECRET,
      { expiresIn: "24h" },
    );

    const candidateBase = (req.body?.frontendBaseUrl || "").trim();
    const safeBase = /^https?:\/\//i.test(candidateBase)
      ? candidateBase.replace(/\/+$/, "")
      : (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");

    const consultUrl = `${safeBase}/consult/${appt._id}?invite=${encodeURIComponent(inviteToken)}`;

    const mailResult = await sendConsultationInviteEmail({
      toEmail: rawEmail,
      recipientName: appt.userData?.name || "Patient",
      doctorName: appt.docData?.name || "Epione Clinician",
      speciality: appt.docData?.speciality || "Consultation",
      slotDate: appt.slotDate,
      slotTime: appt.slotTime,
      consultUrl,
      senderNote: (req.body?.note || "").trim(),
    });

    const isLiveDelivered =
      mailResult.deliveryMode === "smtp" || mailResult.deliveryMode === "resend";

    res.json({
      success: true,
      message: isLiveDelivered
        ? `Consultation link emailed to ${rawEmail}`
        : mailResult.fallbackReason
          ? `Auto-send fallback (${mailResult.fallbackReason}) — use Copy Invite Link or Send via Gmail Web below`
          : `Invite link ready — SMTP credentials not configured in backend/.env (use Gmail Web button or add SMTP/Resend keys)`,
      recipientEmail: rawEmail,
      consultUrl,
      deliveryMode: mailResult.deliveryMode,
      transport: mailResult.transport || "",
      fallbackReason: mailResult.fallbackReason || "",
      previewUrl: mailResult.previewUrl,
      gmailComposeUrl: mailResult.gmailComposeUrl,
      mailtoUrl: mailResult.mailtoUrl,
    });
  } catch (error) {
    console.error("Share Email Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
}

export const shareConsultationByPatient = (req, res) =>
  shareConsultationEmail({ req, res, actorRole: "user" });

export const shareConsultationByDoctor = (req, res) =>
  shareConsultationEmail({ req, res, actorRole: "doctor" });

const BASE_STUN_SERVERS = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
  { urls: "stun:stun2.l.google.com:19302" },
  { urls: "stun:stun.cloudflare.com:3478" },
];

let meteredIceCache = { servers: null, expiresAt: 0 };

function extractBearerOrHeaderToken(req) {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return (req.headers.token || req.headers.invite || "").toString().trim();
}

/**
 * Returns WebRTC STUN/TURN ICE server configuration scoped to signed-in users, doctors, or invite holders.
 */
export async function getIceServers(req, res) {
  try {
    const rawToken = extractBearerOrHeaderToken(req);
    if (!rawToken) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    try {
      jwt.verify(rawToken, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ success: false, message: "Invalid token" });
    }

    const iceServers = [...BASE_STUN_SERVERS];
    let hasTurn = false;

    if (process.env.TURN_URLS && process.env.TURN_USERNAME && process.env.TURN_CREDENTIAL) {
      const urls = process.env.TURN_URLS.split(",")
        .map((u) => u.trim())
        .filter(Boolean);
      if (urls.length) {
        iceServers.push({
          urls,
          username: process.env.TURN_USERNAME.trim(),
          credential: process.env.TURN_CREDENTIAL.trim(),
        });
        hasTurn = true;
      }
    }

    if (process.env.METERED_APP_NAME && process.env.METERED_API_KEY) {
      const now = Date.now();
      if (meteredIceCache.servers && meteredIceCache.expiresAt > now) {
        iceServers.push(...meteredIceCache.servers);
        hasTurn = true;
      } else {
        try {
          const appName = process.env.METERED_APP_NAME.trim();
          const apiKey = process.env.METERED_API_KEY.trim();
          const resp = await fetch(
            `https://${appName}.metered.live/api/v1/turn/credentials?apiKey=${encodeURIComponent(apiKey)}`,
            { signal: AbortSignal.timeout(2500) },
          );
          if (resp.ok) {
            const fetched = await resp.json();
            if (Array.isArray(fetched) && fetched.length) {
              const turnOnly = fetched.filter((item) =>
                JSON.stringify(item.urls || "").includes("turn"),
              );
              meteredIceCache = {
                servers: turnOnly.length ? turnOnly : fetched,
                expiresAt: now + 10 * 60 * 1000,
              };
              iceServers.push(...meteredIceCache.servers);
              hasTurn = true;
            }
          }
        } catch (err) {
          console.warn("Metered TURN lookup skipped:", err?.message || err);
        }
      }
    }

    res.json({ success: true, iceServers, hasTurn });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}
