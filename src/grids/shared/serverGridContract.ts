import type { Employee, EmployeeStatus } from '../../types/employee'
import type { GridPreferenceAdapterProps } from '../../grid-preferences/gridPreferenceContract'

export type ServerGridField = keyof Employee
export type ServerFilterOperator =
  | 'equals' | 'notEqual' | 'contains' | 'notContains' | 'startsWith' | 'endsWith'
  | 'greaterThan' | 'greaterThanOrEqual' | 'lessThan' | 'lessThanOrEqual' | 'between'
  | 'in' | 'isEmpty' | 'isNotEmpty'

export interface ServerGridFilter {
  field: ServerGridField
  operator: ServerFilterOperator
  value?: string | number | Array<string | number>
  valueTo?: string | number
}

export interface ServerGridFilterGroup {
  logic: 'and' | 'or'
  filters: ServerGridFilter[]
}

/**
 * The public request understood by Express. It contains no MUI or AG Grid
 * objects, so the backend can serve either library without depending on it.
 */
export interface ServerGridQuery {
  page: number
  pageSize: number
  search: string
  sort: Array<{ field: ServerGridField; direction: 'asc' | 'desc' }>
  filters: ServerGridFilter[]
  filterGroups: ServerGridFilterGroup[]
}

export type ServerGridScope = Omit<ServerGridQuery, 'page' | 'pageSize'>
export type ServerSelectionScope = 'page' | 'filtered' | 'all'

export interface ServerGridResponse {
  rows: Employee[]
  total: number
  page: number
  pageSize: number
  pageCount: number
}

/**
 * `include` stores selected IDs. `exclude` represents every row matching the
 * submitted query except the stored IDs, including rows not loaded in the UI.
 */
export interface ServerSelection {
  mode: 'include' | 'exclude'
  ids: Set<number>
}

export interface ServerEmployeeGridProps extends GridPreferenceAdapterProps {
  search: string
}

export const emptyServerSelection = (): ServerSelection => ({ mode: 'include', ids: new Set() })

export const emptyServerScope = (search = ''): ServerGridScope => ({
  search,
  sort: [],
  filters: [],
  filterGroups: [],
})

export function isServerRowSelected(selection: ServerSelection, id: number) {
  return selection.mode === 'include' ? selection.ids.has(id) : !selection.ids.has(id)
}

export const serverEmployeeStatuses: EmployeeStatus[] = ['Active', 'On leave', 'Inactive']
