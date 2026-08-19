import type { Request, RequestHandler } from 'express'
import {
  gridPreferenceInputSchema,
  gridPreferenceParamsSchema,
  preferenceUserIdSchema,
} from '../schemas/grid-preference.schema.js'
import {
  deleteGridPreference,
  getGridPreference,
  saveGridPreference,
} from '../services/grid-preference.service.js'

/** Replace this fallback with request.user.id when authentication is added. */
function getPreferenceUserId(request: Request) {
  return preferenceUserIdSchema.parse(request.header('x-demo-user-id') ?? 'demo-user')
}

export const getGridPreferenceHandler: RequestHandler = async (request, response) => {
  const { gridKey } = gridPreferenceParamsSchema.parse(request.params)
  response.json(await getGridPreference(getPreferenceUserId(request), gridKey))
}

export const saveGridPreferenceHandler: RequestHandler = async (request, response) => {
  const { gridKey } = gridPreferenceParamsSchema.parse(request.params)
  const input = gridPreferenceInputSchema.parse(request.body)
  response.json(await saveGridPreference(getPreferenceUserId(request), gridKey, input))
}

export const deleteGridPreferenceHandler: RequestHandler = async (request, response) => {
  const { gridKey } = gridPreferenceParamsSchema.parse(request.params)
  await deleteGridPreference(getPreferenceUserId(request), gridKey)
  response.status(204).send()
}
