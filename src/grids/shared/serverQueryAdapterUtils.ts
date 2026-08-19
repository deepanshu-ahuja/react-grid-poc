import type { ServerGridField } from './serverGridContract'

const allowedFields = new Set<ServerGridField>([
  'id', 'name', 'email', 'department', 'role', 'location', 'salary', 'startDate', 'status',
])

export const searchableServerFields: ServerGridField[] = [
  'name', 'email', 'department', 'role', 'location', 'status',
]

export function isServerGridField(value: string): value is ServerGridField {
  return allowedFields.has(value as ServerGridField)
}

/** Normalize library values before they enter the library-neutral API body. */
export function normalizeServerFilterValue(
  field: ServerGridField,
  value: unknown,
): string | number | Array<string | number> | undefined {
  if (value === undefined || value === null || value === '') return undefined
  if (Array.isArray(value)) {
    return value
      .map((item) => normalizeServerFilterValue(field, item))
      .filter((item): item is string | number => typeof item === 'string' || typeof item === 'number')
  }
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  if (field === 'salary' || field === 'id') {
    const number = Number(value)
    return Number.isFinite(number) ? number : undefined
  }
  return String(value)
}
