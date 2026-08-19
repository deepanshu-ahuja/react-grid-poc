import { GridPreferenceModel } from '../models/grid-preference.model.js'
import type { GridPreferenceInput, GridPreferenceKey } from '../schemas/grid-preference.schema.js'

const emptyState = { search: '', gridState: {} }

function toResponse(
  gridKey: GridPreferenceKey,
  preference?: {
    schemaVersion: number
    state: GridPreferenceInput['state']
    updatedAt?: Date
  } | null,
) {
  return {
    gridKey,
    schemaVersion: preference?.schemaVersion ?? 1,
    state: preference?.state ?? emptyState,
    updatedAt: preference?.updatedAt?.toISOString() ?? null,
  }
}

export async function getGridPreference(userId: string, gridKey: GridPreferenceKey) {
  const preference = await GridPreferenceModel.findOne({ userId, gridKey }).lean()
  return toResponse(gridKey, preference as Parameters<typeof toResponse>[1])
}

export async function saveGridPreference(
  userId: string,
  gridKey: GridPreferenceKey,
  input: GridPreferenceInput,
) {
  const preference = await GridPreferenceModel.findOneAndUpdate(
    { userId, gridKey },
    { $set: { schemaVersion: input.schemaVersion, state: input.state } },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  ).lean()
  return toResponse(gridKey, preference as Parameters<typeof toResponse>[1])
}

export async function deleteGridPreference(userId: string, gridKey: GridPreferenceKey) {
  await GridPreferenceModel.deleteOne({ userId, gridKey })
}
