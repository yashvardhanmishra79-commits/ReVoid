import { getDatabaseStatus } from '../utils/databaseStatus.js'

export function getHealth(_req, res) {
  res.status(200).json({
    success: true,
    message: 'ReVoid API is running',
    database: getDatabaseStatus(),
  })
}

export function getReadiness(_req, res) {
  const database = getDatabaseStatus()
  const isReady = database === 'connected'

  res.status(isReady ? 200 : 503).json({
    success: isReady,
    message: isReady ? 'ReVoid API is ready' : 'ReVoid API is not ready',
    database,
  })
}
