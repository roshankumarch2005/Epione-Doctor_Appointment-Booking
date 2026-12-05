import mongoose from "mongoose"

const appointmentSchema = new mongoose.Schema({
    userId: { type: String, required: true },
    docId: { type: String, required: true },
    slotDate: { type: String, required: true },
    slotTime: { type: String, required: true },
    userData: { type: Object, required: true },
    docData: { type: Object, required: true },
    amount: { type: Number, required: true },
    date: { type: Number, required: true },
    cancelled: { type: Boolean, default: false },
    payment: { type: Boolean, default: false },
    isCompleted: { type: Boolean, default: false },
    mode: { type: String, enum: ['in-person', 'video'], default: 'in-person' },
    queueStatus: {
        type: String,
        enum: ['scheduled', 'waiting', 'in-call', 'completed', 'cancelled'],
        default: 'scheduled'
    },
    paymentStatus: {
        type: String,
        enum: ['cash', 'pending_hold', 'paid'],
        default: 'cash'
    },
    holdExpiresAt: { type: Number, default: null },
    triageSummary: { type: Object, default: null },
    messages: { type: Array, default: [] },
    transcript: { type: Array, default: [] },
    clinicalSummary: { type: Object, default: null },
    callMeta: { type: Object, default: { startedAt: null, endedAt: null, durationSec: 0 } }
}, { minimize: false })

const appointmentModel = mongoose.models.appointment || mongoose.model("appointment", appointmentSchema)
export default appointmentModel