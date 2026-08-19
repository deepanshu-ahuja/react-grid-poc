import type { FilterQuery } from 'mongoose'
import { EmployeeModel } from '../models/employee.model.js'
import type {
  GridFilter, GridQuery, SelectionBulkStatus, SelectionExport, SelectionQuery,
} from '../schemas/grid-query.schema.js'

type EmployeeFilter = FilterQuery<InstanceType<typeof EmployeeModel>>

// Public API fields are mapped explicitly to database fields. In particular,
// clients know `id`, while Mongo stores the stable numeric `employeeId`.
const databaseFields = {
  id: 'employeeId', name: 'name', email: 'email', department: 'department', role: 'role',
  location: 'location', salary: 'salary', startDate: 'startDate', status: 'status',
} as const

const searchableFields = ['name', 'email', 'department', 'role', 'location', 'status'] as const

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function normalizeValue(field: GridFilter['field'], value: string | number) {
  if (field === 'salary' || field === 'id') return Number(value)
  if (field === 'startDate') return new Date(value)
  return value
}

/** Translate one validated, library-neutral filter into a MongoDB condition. */
function toMongoFilter(filter: GridFilter): EmployeeFilter {
  const field = databaseFields[filter.field]
  const rawValue = Array.isArray(filter.value) ? filter.value : filter.value ?? ''
  const value = Array.isArray(rawValue) ? rawValue.map((item) => normalizeValue(filter.field, item)) : normalizeValue(filter.field, rawValue)

  switch (filter.operator) {
    case 'equals': return { [field]: value }
    case 'notEqual': return { [field]: { $ne: value } }
    case 'contains': return { [field]: { $regex: escapeRegex(String(value)), $options: 'i' } }
    case 'notContains': return { [field]: { $not: { $regex: escapeRegex(String(value)), $options: 'i' } } }
    case 'startsWith': return { [field]: { $regex: `^${escapeRegex(String(value))}`, $options: 'i' } }
    case 'endsWith': return { [field]: { $regex: `${escapeRegex(String(value))}$`, $options: 'i' } }
    case 'greaterThan': return { [field]: { $gt: value } }
    case 'greaterThanOrEqual': return { [field]: { $gte: value } }
    case 'lessThan': return { [field]: { $lt: value } }
    case 'lessThanOrEqual': return { [field]: { $lte: value } }
    case 'between': return { [field]: { $gte: value, $lte: normalizeValue(filter.field, filter.valueTo ?? '') } }
    case 'in': return { [field]: { $in: Array.isArray(value) ? value : [value] } }
    case 'isEmpty': return { $or: [{ [field]: null }, { [field]: '' }] }
    case 'isNotEmpty': return { [field]: { $nin: [null, ''] } }
  }
}

export function buildMongoQuery(query: Omit<GridQuery, 'page' | 'pageSize'>): EmployeeFilter {
  const clauses: EmployeeFilter[] = query.filters.map(toMongoFilter)
  for (const group of query.filterGroups) {
    const groupFilters = group.filters.map(toMongoFilter)
    clauses.push(group.logic === 'or' ? { $or: groupFilters } : { $and: groupFilters })
  }
  if (query.search) {
    const regex = { $regex: escapeRegex(query.search), $options: 'i' }
    clauses.push({ $or: searchableFields.map((field) => ({ [field]: regex })) })
  }
  return clauses.length ? { $and: clauses } : {}
}

function buildMongoSort(sortItems: GridQuery['sort']) {
  const sort: Record<string, 1 | -1> = Object.fromEntries(
    sortItems.map(({ field, direction }) => [databaseFields[field], direction === 'asc' ? 1 : -1]),
  )
  if (!sortItems.length) sort.employeeId = 1
  return sort
}

function buildSelectionMongoQuery(
  selection: SelectionBulkStatus['selection'] | SelectionExport['selection'],
  query: SelectionBulkStatus['query'] | SelectionExport['query'],
): EmployeeFilter {
  const scopedQuery = buildMongoQuery(query)
  const employeeIds = selection.mode === 'include' ? { $in: selection.ids } : { $nin: selection.ids }
  return { $and: [scopedQuery, { employeeId: employeeIds }] }
}

/** Execute one server-side grid page and return the total for its paginator. */
export async function queryEmployees(query: GridQuery) {
  const mongoQuery = buildMongoQuery(query)
  const sort = buildMongoSort(query.sort)

  const [documents, total] = await Promise.all([
    EmployeeModel.find(mongoQuery).sort(sort).skip(query.page * query.pageSize).limit(query.pageSize).lean({ virtuals: true }),
    EmployeeModel.countDocuments(mongoQuery),
  ])

  const rows = documents.map(({ _id, employeeId, ...employee }) => {
    void _id
    return { ...employee, id: employeeId }
  })
  return { rows, total, page: query.page, pageSize: query.pageSize, pageCount: Math.ceil(total / query.pageSize) }
}

/** Apply one status mutation to explicit IDs or an entire filtered/all scope. */
export async function bulkUpdateSelectionStatus({ selection, query, status }: SelectionBulkStatus) {
  const mongoQuery = buildSelectionMongoQuery(selection, query)
  const result = await EmployeeModel.updateMany(
    mongoQuery,
    { $set: { status } },
    { runValidators: true },
  )
  return { matched: result.matchedCount, modified: result.modifiedCount, status }
}

/** Load selected rows on the server; the browser may not have these pages cached. */
export async function exportSelection({ selection, query }: SelectionExport) {
  const mongoQuery = buildSelectionMongoQuery(selection, query)
  const total = await EmployeeModel.countDocuments(mongoQuery)
  if (total > 10_000) throw new Error('CSV export is limited to 10,000 employees')

  const documents = await EmployeeModel.find(mongoQuery).sort(buildMongoSort(query.sort)).lean()
  return documents.map(({ _id, employeeId, ...employee }) => {
    void _id
    return { ...employee, id: employeeId }
  })
}

export async function resolveSelection(selection: SelectionQuery) {
  // `include` means only these IDs. `exclude` means every row matching the
  // current filter except these IDs—needed for select-all across unloaded pages.
  const mongoQuery = buildMongoQuery({
    ...selection.query,
    filters: selection.query.filters ?? [],
    filterGroups: selection.query.filterGroups ?? [],
    sort: selection.query.sort ?? [],
    search: selection.query.search ?? '',
  })
  const matchingSelectedIds = await EmployeeModel.distinct('employeeId', { ...mongoQuery, employeeId: { $in: selection.ids } })

  if (selection.mode === 'include') {
    return { mode: selection.mode, selectedCount: matchingSelectedIds.length, selectedIds: matchingSelectedIds }
  }

  const totalMatching = await EmployeeModel.countDocuments(mongoQuery)
  return { mode: selection.mode, selectedCount: Math.max(0, totalMatching - matchingSelectedIds.length), excludedIds: matchingSelectedIds }
}
