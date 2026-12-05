import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import appointmentModel from "../models/appointmentModel.js";

let ioInstance = null;

function extractSocketIdentity(handshake) {
  const token = handshake?.auth?.token;
  const invite = handshake?.auth?.invite;
  const role = handshake?.auth?.role;

  if (token && typeof token === "string") {
    try {
      const clean = token.startsWith("Bearer ") ? token.slice(7) : token;
      const decoded = jwt.verify(clean, process.env.JWT_SECRET);
      if (decoded?.id) {
        return {
          role: role === "doctor" ? "doctor" : "user",
          id: decoded.id.toString(),
        };
      }
    } catch {
      // Fall through to invite token check
    }
  }

  if (invite && typeof invite === "string") {
    try {
      const decoded = jwt.verify(invite, process.env.JWT_SECRET);
      if (decoded?.purpose === "consult-invite" && decoded?.appointmentId) {
        return {
          role: "user",
          inviteAppointmentId: decoded.appointmentId.toString(),
        };
      }
    } catch {
      return null;
    }
  }

  return null;
}

async function isAuthorizedForAppointment(identity, appointmentId) {
  if (!identity || !appointmentId) return false;
  if (identity.inviteAppointmentId) {
    return identity.inviteAppointmentId === appointmentId.toString();
  }
  const appt = await appointmentModel
    .findById(appointmentId)
    .select("userId docId");
  if (!appt) return false;
  if (identity.role === "user") return appt.userId === identity.id;
  if (identity.role === "doctor") return appt.docId === identity.id;
  return false;
}

/**
 * Initializes Socket.IO for live slot sync, waiting room queue updates, WebRTC signaling, and consultation chat.
 */
export function initSocketServer(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: true,
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  ioInstance.on("connection", (socket) => {
    socket.data.identity = extractSocketIdentity(socket.handshake);

    socket.on("watch:doctor", (docId) => {
      if (docId) socket.join(`doc:${docId}`);
    });

    socket.on("unwatch:doctor", (docId) => {
      if (docId) socket.leave(`doc:${docId}`);
    });

    socket.on("join:appointment", async (appointmentId, ack) => {
      const ok = await isAuthorizedForAppointment(
        socket.data.identity,
        appointmentId,
      );
      if (!ok) {
        if (typeof ack === "function") ack({ ok: false });
        return;
      }

      const room = `appt:${appointmentId}`;
      socket.join(room);
      if (typeof ack === "function") ack({ ok: true, role: socket.data.identity.role });

      socket.to(room).emit("consult:peer-joined", {
        role: socket.data.identity.role,
        at: Date.now(),
      });
    });

    const relayToRoom = (eventName) => {
      socket.on(eventName, ({ appointmentId, ...payload }) => {
        if (!appointmentId) return;
        const room = `appt:${appointmentId}`;
        if (!socket.rooms.has(room)) return;
        socket.to(room).emit(eventName, {
          ...payload,
          fromRole: socket.data.identity?.role,
        });
      });
    };

    relayToRoom("webrtc:ready");
    relayToRoom("webrtc:offer");
    relayToRoom("webrtc:answer");
    relayToRoom("webrtc:ice");
    relayToRoom("webrtc:media-state");
    relayToRoom("webrtc:hangup");
    relayToRoom("chat:typing");
  });

  return ioInstance;
}

export function getIO() {
  return ioInstance;
}

export function emitSlotUpdate(docId, payload) {
  if (!ioInstance || !docId) return;
  ioInstance.to(`doc:${docId}`).emit("slot:updated", payload);
}

export function emitToAppointment(appointmentId, eventName, payload) {
  if (!ioInstance || !appointmentId) return;
  ioInstance.to(`appt:${appointmentId}`).emit(eventName, payload);
}
