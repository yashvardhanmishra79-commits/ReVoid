import mongoose from 'mongoose'

const statusByReadyState = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
}

export function getDatabaseStatus() {
  return statusByReadyState[mongoose.connection.readyState] ?? 'unknown'
}
