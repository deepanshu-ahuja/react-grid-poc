import type { ErrorRequestHandler } from 'express'
import { MongooseError } from 'mongoose'
import { ZodError } from 'zod'

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  void _next
  if (error instanceof ZodError) {
    response.status(400).json({ error: 'Invalid request', issues: error.issues })
    return
  }

  if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) {
    const duplicate = error as { keyPattern?: Record<string, unknown> }
    response.status(409).json({
      error: duplicate.keyPattern?.email
        ? 'An employee with that email already exists'
        : 'A record with those unique fields already exists',
    })
    return
  }

  if (error instanceof MongooseError) {
    response.status(400).json({ error: error.message })
    return
  }

  console.error(error)
  response.status(500).json({ error: 'Internal server error' })
}
