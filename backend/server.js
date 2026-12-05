import express from 'express'
import http from 'http'
import cors from 'cors'
import 'dotenv/config'
import mongoose from 'mongoose'
import connectDB from './config/mongodb.js'
import connectCloudinary from './config/cloudinary.js'
import adminRouter from './routes/adminRoute.js'
import doctorRouter from './routes/doctorRoute.js'
import userRouter from './routes/userRoute.js'
import { initSocketServer } from './realtime/socketServer.js'
import { releaseExpiredHolds } from './services/slotHoldService.js'

// app config
const app = express()
const server = http.createServer(app)
const port = process.env.PORT || 4000

// Connect to database & Cloudinary
connectDB()
connectCloudinary()

// Initialize WebSocket signaling & live queue hub
initSocketServer(server)

// middlewares
app.use(express.json({
  verify: (req, res, buf) => {
    req.rawBody = buf
  }
}))
app.use(cors())

// api endpoints
app.use('/api/admin', adminRouter)
app.use('/api/doctor', doctorRouter)
app.use("/api/user", userRouter)

app.get("/", (req, res) => {
  res.send("API Working")
});

app.get('/test-db', (req, res) => {
  const state = mongoose.connection.readyState;
  if (state === 1) {
    res.send('Database is connected');
  } else {
    res.status(500).send('Database is NOT connected');
  }
});

// Periodically expire unconfirmed 10-minute video payment holds
setInterval(() => {
  if (mongoose.connection.readyState === 1) {
    releaseExpiredHolds().catch((err) => console.error('Hold sweep error:', err.message))
  }
}, 60 * 1000)

server.listen(port, () => console.log(`Server started on PORT:${port}`))
