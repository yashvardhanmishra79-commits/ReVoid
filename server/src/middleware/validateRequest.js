import { HttpError } from '../utils/httpError.js'

export function validateRequest(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body)

    if (!result.success) {
      const firstIssue = result.error.issues[0]
      const field = firstIssue.path.join('.')
      const message = field ? `${field}: ${firstIssue.message}` : firstIssue.message
      next(new HttpError(400, message))
      return
    }

    req.body = result.data
    next()
  }
}

export function validateQuery(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.query)
    if (!result.success) {
      const firstIssue = result.error.issues[0]
      const field = firstIssue.path.join('.')
      const message = field ? `${field}: ${firstIssue.message}` : firstIssue.message
      next(new HttpError(400, message))
      return
    }
    req.validatedQuery = result.data
    next()
  }
}

export function validateObjectIdParam(name = 'id') {
  return (req, _res, next) => {
    const value = req.params[name]
    if (typeof value !== 'string' || !/^[a-f\d]{24}$/i.test(value)) {
      next(new HttpError(400, `${name}: must be a valid identifier`))
      return
    }
    next()
  }
}
