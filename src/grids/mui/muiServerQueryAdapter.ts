import type { GridFilterModel, GridSortModel } from '@mui/x-data-grid'
import type {
  ServerFilterOperator,
  ServerGridField,
  ServerGridFilter,
  ServerGridFilterGroup,
  ServerGridQuery,
} from '../shared/serverGridContract'
import {
  isServerGridField,
  normalizeServerFilterValue,
  searchableServerFields,
} from '../shared/serverQueryAdapterUtils'

const muiOperators: Record<string, ServerFilterOperator | undefined> = {
  contains: 'contains',
  doesNotContain: 'notContains',
  equals: 'equals',
  doesNotEqual: 'notEqual',
  startsWith: 'startsWith',
  endsWith: 'endsWith',
  '=': 'equals',
  '!=': 'notEqual',
  '>': 'greaterThan',
  '>=': 'greaterThanOrEqual',
  '<': 'lessThan',
  '<=': 'lessThanOrEqual',
  is: 'equals',
  not: 'notEqual',
  after: 'greaterThan',
  onOrAfter: 'greaterThanOrEqual',
  before: 'lessThan',
  onOrBefore: 'lessThanOrEqual',
  isEmpty: 'isEmpty',
  isNotEmpty: 'isNotEmpty',
  isAnyOf: 'in',
}

function toServerFilter(item: GridFilterModel['items'][number]): ServerGridFilter | null {
  if (!isServerGridField(item.field)) return null
  const operator = muiOperators[item.operator]
  if (!operator) return null
  const value = normalizeServerFilterValue(item.field, item.value)
  if (value === undefined && operator !== 'isEmpty' && operator !== 'isNotEmpty') return null
  return { field: item.field, operator, ...(value === undefined ? {} : { value }) }
}

/** Translate MUI's public models into the grid-neutral Express payload. */
export function muiModelsToServerQuery(
  pagination: { page: number; pageSize: number },
  sortModel: GridSortModel,
  filterModel: GridFilterModel,
  search: string,
): ServerGridQuery {
  const columnFilters = filterModel.items.map(toServerFilter).filter((item): item is ServerGridFilter => item !== null)
  const filterGroups: ServerGridFilterGroup[] = []

  if (columnFilters.length) {
    filterGroups.push({ logic: filterModel.logicOperator === 'or' ? 'or' : 'and', filters: columnFilters })
  }

  for (const token of filterModel.quickFilterValues ?? []) {
    if (String(token).trim()) {
      filterGroups.push({
        logic: 'or',
        filters: searchableServerFields.map((field) => ({
          field,
          operator: 'contains',
          value: String(token).trim(),
        })),
      })
    }
  }

  return {
    ...pagination,
    search,
    sort: sortModel
      .filter((item) => isServerGridField(item.field) && (item.sort === 'asc' || item.sort === 'desc'))
      .map((item) => ({
        field: item.field as ServerGridField,
        direction: item.sort as 'asc' | 'desc',
      })),
    filters: [],
    filterGroups,
  }
}
