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

async function getRoomPresence(room, excludeSocketId = null) {
  if (!ioInstance) {
    return {
      doctorOnline: false,
      patientOnline: false,
      doctorVideoReady: false,
      patientVideoReady: false,
    };
  }
  const sockets = await ioInstance.in(room).fetchSockets();
  let doctorOnline = false;
  let patientOnline = false;
  let doctorVideoReady = false;
  let patientVideoReady = false;

  for (const s of sockets) {
    if (excludeSocketId && s.id === excludeSocketId) continue;
    const role = s.data?.identity?.role;
    const ready = Boolean(s.data?.videoReady);
    if (role === "doctor") {
      doctorOnline = true;
      if (ready) doctorVideoReady = true;
    } else if (role === "user") {
      patientOnline = true;
      if (ready) patientVideoReady = true;
    }
  }

  return {
    doctorOnline,
    patientOnline,
    doctorVideoReady,
    patientVideoReady,
  };
}

async function ensureJoinedRoom(socket, appointmentId) {
  if (!appointmentId) return null;
  const room = `appt:${appointmentId}`;
  if (socket.rooms.has(room)) return room;

  const ok = await isAuthorizedForAppointment(
    socket.data.identity,
    appointmentId,
  );
  if (!ok) return null;
  await socket.join(room);
  return room;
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
    pingInterval: 20000,
    pingTimeout: 25000,
  });

  ioInstance.on("connection", (socket) => {
    socket.data.identity = extractSocketIdentity(socket.handshake);
    socket.data.videoReady = false;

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
      await socket.join(room);
      const presence = await getRoomPresence(room);

      if (typeof ack === "function") {
        ack({
          ok: true,
          role: socket.data.identity.role,
          ...presence,
        });
      }

      ioInstance.to(room).emit("consult:presence", presence);
      socket.to(room).emit("consult:peer-joined", {
        role: socket.data.identity.role,
        at: Date.now(),
      });
    });

    const relayToRoom = (eventName, onBeforeRelay = null) => {
      socket.on(eventName, async (data = {}) => {
        const { appointmentId, ...payload } = data || {};
        const room = await ensureJoinedRoom(socket, appointmentId);
        if (!room) return;

        if (typeof onBeforeRelay === "function") {
          await onBeforeRelay(room, payload);
        }

        socket.to(room).emit(eventName, {
          ...payload,
          fromRole: socket.data.identity?.role,
        });
      });
    };

    relayToRoom("webrtc:ready", async (room, payload) => {
      socket.data.videoReady = payload?.active !== false;
      const presence = await getRoomPresence(room);
      ioInstance.to(room).emit("consult:presence", presence);
    });

    relayToRoom("webrtc:hangup", async (room) => {
      socket.data.videoReady = false;
      const presence = await getRoomPresence(room);
      ioInstance.to(room).emit("consult:presence", presence);
    });

    relayToRoom("webrtc:offer");
    relayToRoom("webrtc:answer");
    relayToRoom("webrtc:ice");
    relayToRoom("webrtc:media-state");
    relayToRoom("chat:typing");

    socket.on("disconnecting", async () => {
      socket.data.videoReady = false;
      for (const room of socket.rooms) {
        if (!room.startsWith("appt:")) continue;
        const presence = await getRoomPresence(room, socket.id);
        socket.to(room).emit("consult:presence", presence);
        socket.to(room).emit("consult:peer-left", {
          role: socket.data.identity?.role,
          at: Date.now(),
        });
      }
    });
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
