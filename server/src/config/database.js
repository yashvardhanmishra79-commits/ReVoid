import mongoose from 'mongoose'
import { env } from './env.js'

export async function connectDatabase() {
  await mongoose.connect(env.MONGO_URI, {
    serverSelectionTimeoutMS: 5_000,
  })

  if (env.NODE_ENV === 'production') {
    const topology = await mongoose.connection.db.admin().command({ hello: 1 })
    if (!topology.setName && topology.msg !== 'isdbgrid') {
      throw new Error(
        'Production MongoDB must be a replica set or mongos to support atomic transactions',
      )
    }
  }
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect()
  }
}

export function registerDatabaseEventHandlers() {
  mongoose.connection.on('disconnected', () => {
    console.error('MongoDB disconnected')
  })

  mongoose.connection.on('reconnected', () => {
    console.log('MongoDB reconnected')
  })
}
