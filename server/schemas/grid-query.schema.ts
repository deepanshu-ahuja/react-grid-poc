import { z } from 'zod'

export const gridFields = [
  'id', 'name', 'email', 'department', 'role', 'location', 'salary', 'startDate', 'status',
] as const

// Never accept arbitrary field names or MongoDB operators from the browser.
// The service translates this small public contract into safe Mongo queries.
const sortSchema = z.object({
  field: z.enum(gridFields),
  direction: z.enum(['asc', 'desc']),
})

const filterSchema = z.object({
  field: z.enum(gridFields),
  operator: z.enum([
    'equals', 'notEqual', 'contains', 'notContains', 'startsWith', 'endsWith',
    'greaterThan', 'greaterThanOrEqual', 'lessThan', 'lessThanOrEqual', 'between',
    'in', 'isEmpty', 'isNotEmpty',
  ]),
  value: z.union([z.string(), z.number(), z.array(z.union([z.string(), z.number()]))]).optional(),
  valueTo: z.union([z.string(), z.number()]).optional(),
})

// A group preserves grid-native compound filters without exposing MongoDB
// syntax. For example, AG Grid can send "salary > 90000 OR salary < 50000",
// while MUI can combine its active filter items with AND or OR.
const filterGroupSchema = z.object({
  logic: z.enum(['and', 'or']),
  filters: z.array(filterSchema).min(1).max(10),
})

export const gridQuerySchema = z.object({
  page: z.number().int().min(0).default(0),
  pageSize: z.number().int().min(1).max(500).default(25),
  search: z.string().trim().max(200).default(''),
  sort: z.array(sortSchema).max(5).default([]),
  filters: z.array(filterSchema).max(30).default([]),
  filterGroups: z.array(filterGroupSchema).max(30).default([]),
})

const selectionStateSchema = z.object({
  mode: z.enum(['include', 'exclude']),
  ids: z.array(z.number().int().positive()).max(10000).default([]),
})

const gridScopeSchema = gridQuerySchema.omit({ page: true, pageSize: true })

export const selectionQuerySchema = selectionStateSchema.extend({
  query: gridQuerySchema.omit({ page: true, pageSize: true }).default({ search: '', sort: [], filters: [], filterGroups: [] }),
})

export const selectionBulkStatusSchema = z.object({
  selection: selectionStateSchema,
  query: gridScopeSchema,
  status: z.enum(['Active', 'On leave', 'Inactive']),
})

export const selectionExportSchema = z.object({
  selection: selectionStateSchema,
  query: gridScopeSchema,
})

export type GridQuery = z.infer<typeof gridQuerySchema>
export type GridFilter = GridQuery['filters'][number]
export type SelectionQuery = z.infer<typeof selectionQuerySchema>
export type SelectionBulkStatus = z.infer<typeof selectionBulkStatusSchema>
export type SelectionExport = z.infer<typeof selectionExportSchema>
