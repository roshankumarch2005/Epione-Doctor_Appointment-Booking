import { io } from 'socket.io-client'

/**
 * Creates a Socket.IO client scoped to Epione using user/doctor auth or a single-visit invite token.
 */
export function createEpioneSocket({
  backendUrl,
  token = '',
  invite = '',
  role = 'user',
}) {
  return io(backendUrl, {
    auth: { token, invite, role },
    transports: ['websocket', 'polling'],
  })
}
