import { z } from 'zod'

export const gridPreferenceKeys = [
  'employees-mui-client',
  'employees-mui-server',
  'employees-ag-client',
  'employees-ag-server',
] as const

export const gridPreferenceKeySchema = z.enum(gridPreferenceKeys)
export const gridPreferenceParamsSchema = z.object({ gridKey: gridPreferenceKeySchema }).strict()

const serializableObjectSchema = z.record(z.string().max(100), z.unknown())

export const gridPreferenceStateSchema = z.object({
  search: z.string().max(200),
  gridState: serializableObjectSchema,
}).strict()

export const gridPreferenceInputSchema = z.object({
  schemaVersion: z.literal(1),
  state: gridPreferenceStateSchema,
}).strict().refine(
  (value) => JSON.stringify(value).length <= 250_000,
  'Grid preference state must be 250 KB or smaller',
)

export const preferenceUserIdSchema = z.string()
  .trim()
  .min(1)
  .max(100)
  .regex(/^[a-zA-Z0-9._@-]+$/, 'Invalid preference user ID')

export type GridPreferenceKey = z.infer<typeof gridPreferenceKeySchema>
export type GridPreferenceInput = z.infer<typeof gridPreferenceInputSchema>
