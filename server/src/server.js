import http from 'node:http'
import app from './app.js'
import {
  connectDatabase,
  disconnectDatabase,
  registerDatabaseEventHandlers,
} from './config/database.js'
import { env } from './config/env.js'

const server = http.createServer(app)
const shutdownTimeoutMs = 10_000
let shutdownPromise

function closeHttpServer() {
  if (!server.listening) {
    return Promise.resolve()
  }

  return new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error)
        return
      }

      resolve()
    })
  })
}

function shutdown(signal) {
  if (shutdownPromise) {
    return shutdownPromise
  }

  shutdownPromise = (async () => {
    console.log(`${signal} received. Closing ReVoid API.`)

    const shutdownTimer = setTimeout(() => {
      console.error('Graceful shutdown timed out')
      process.exitCode = 1
      process.exit(1)
    }, shutdownTimeoutMs)

    try {
      await closeHttpServer()
      await disconnectDatabase()
    } catch (error) {
      console.error(
        `Graceful shutdown failed: ${error instanceof Error ? error.name : 'Unknown error'}`,
      )
      process.exitCode = 1
    } finally {
      clearTimeout(shutdownTimer)
    }
  })()

  return shutdownPromise
}

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${env.PORT} is already in use`)
  } else {
    console.error(
      `HTTP server error: ${error.code ?? (error instanceof Error ? error.name : 'Unknown error')}`,
    )
  }

  process.exitCode = 1
  void shutdown('HTTP_SERVER_ERROR')
})

async function startDatabase() {
  try {
    registerDatabaseEventHandlers()
    await connectDatabase()
    console.log('MongoDB connected')

    server.listen(env.PORT, () => {
      console.log(`ReVoid API listening on port ${env.PORT}`)
    })
  } catch (error) {
    console.error(
      `MongoDB connection failed: ${error instanceof Error ? error.name : 'Unknown error'}`,
    )
    process.exitCode = 1
  }
}

process.once('SIGTERM', () => {
  void shutdown('SIGTERM')
})

process.once('SIGINT', () => {
  void shutdown('SIGINT')
})

void startDatabase()
