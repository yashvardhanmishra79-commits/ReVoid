import { HttpError } from '../utils/httpError.js'

export function errorHandler(error, _req, res, next) {
  if (res.headersSent) {
    next(error)
    return
  }

  if (error?.code === 11000) {
    res.status(409).json({
      success: false,
      message: 'A record with these details already exists',
    })
    return
  }

  if (error instanceof SyntaxError && error.status === 400) {
    res.status(400).json({
      success: false,
      message: 'Malformed JSON payload',
    })
    return
  }

  const statusCode =
    error instanceof HttpError
      ? error.statusCode
      : typeof error.statusCode === 'number'
        ? error.statusCode
        : 500

  if (statusCode >= 500) {
    console.error('Unhandled request error:', error.name ?? 'Error')
  }

  res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? 'Internal server error' : error.message,
  })
}
