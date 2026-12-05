import appointmentModel from "../models/appointmentModel.js";
import doctorModel from "../models/doctorModel.js";
import { emitSlotUpdate } from "../realtime/socketServer.js";

export const HOLD_TTL_MS = 10 * 60 * 1000;

/**
 * Computes upcoming unbooked 30-minute slots for a doctor across the next few days.
 */
export function computeNextOpenSlots(doctor, days = 4, limit = 6) {
  const results = [];
  const bookedMap = doctor?.slots_booked || {};
  const now = new Date();

  for (let i = 0; i < days && results.length < limit; i++) {
    const cursor = new Date(now);
    cursor.setDate(now.getDate() + i);
    const end = new Date(cursor);
    end.setHours(21, 0, 0, 0);

    if (i === 0) {
      cursor.setHours(cursor.getHours() > 10 ? cursor.getHours() + 1 : 10);
      cursor.setMinutes(cursor.getMinutes() > 30 ? 30 : 0, 0, 0);
    } else {
      cursor.setHours(10, 0, 0, 0);
    }

    while (cursor < end && results.length < limit) {
      const slotTime = cursor.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
      const slotDate = `${cursor.getDate()}_${cursor.getMonth() + 1}_${cursor.getFullYear()}`;
      const taken = Array.isArray(bookedMap[slotDate])
        ? bookedMap[slotDate].includes(slotTime)
        : false;

      if (!taken) {
        results.push({ slotDate, slotTime });
      }
      cursor.setMinutes(cursor.getMinutes() + 30);
    }
  }

  return results;
}

/**
 * Atomically releases expired PENDING_HOLD online reservations whose 10-minute payment window elapsed.
 */
export async function releaseExpiredHolds() {
  const now = Date.now();
  const expired = await appointmentModel.find({
    cancelled: false,
    payment: false,
    paymentStatus: "pending_hold",
    holdExpiresAt: { $ne: null, $lte: now },
  });

  for (const appt of expired) {
    const updated = await appointmentModel.findOneAndUpdate(
      { _id: appt._id, cancelled: false, payment: false },
      { cancelled: true, queueStatus: "cancelled", holdExpiresAt: null },
      { new: true },
    );
    if (!updated) continue;

    await doctorModel.findByIdAndUpdate(appt.docId, {
      $pull: { [`slots_booked.${appt.slotDate}`]: appt.slotTime },
    });

    emitSlotUpdate(appt.docId, {
      docId: appt.docId,
      slotDate: appt.slotDate,
      slotTime: appt.slotTime,
      action: "released",
    });
  }

  return expired.length;
}
