import type {
  FilterModel,
  ICombinedSimpleModel,
  ISimpleFilterModel,
  SortModelItem,
} from 'ag-grid-community'
import type {
  ServerFilterOperator,
  ServerGridField,
  ServerGridFilter,
  ServerGridFilterGroup,
  ServerGridQuery,
} from '../shared/serverGridContract'
import { isServerGridField, normalizeServerFilterValue } from '../shared/serverQueryAdapterUtils'

const agOperators: Record<string, ServerFilterOperator | undefined> = {
  equals: 'equals',
  notEqual: 'notEqual',
  contains: 'contains',
  notContains: 'notContains',
  startsWith: 'startsWith',
  endsWith: 'endsWith',
  greaterThan: 'greaterThan',
  greaterThanOrEqual: 'greaterThanOrEqual',
  lessThan: 'lessThan',
  lessThanOrEqual: 'lessThanOrEqual',
  inRange: 'between',
  blank: 'isEmpty',
  notBlank: 'isNotEmpty',
}

type AgSimpleModel = ISimpleFilterModel & {
  filter?: string | number | null
  filterTo?: string | number | null
  dateFrom?: string | null
  dateTo?: string | null
}

function toServerFilter(field: ServerGridField, model: AgSimpleModel): ServerGridFilter | null {
  const operator = model.type ? agOperators[model.type] : undefined
  if (!operator) return null
  const value = normalizeServerFilterValue(field, model.dateFrom ?? model.filter)
  const valueTo = normalizeServerFilterValue(field, model.dateTo ?? model.filterTo)
  if (value === undefined && operator !== 'isEmpty' && operator !== 'isNotEmpty') return null
  return {
    field,
    operator,
    ...(value === undefined ? {} : { value }),
    ...(valueTo === undefined ? {} : { valueTo: valueTo as string | number }),
  }
}

function isCombined(model: unknown): model is ICombinedSimpleModel<AgSimpleModel> {
  return typeof model === 'object' && model !== null && 'conditions' in model && Array.isArray(model.conditions)
}

/** Translate AG Infinite Row Model arguments into the same Express payload MUI uses. */
export function agModelsToServerQuery(
  startRow: number,
  endRow: number,
  sortModel: SortModelItem[],
  filterModel: FilterModel,
  search: string,
): ServerGridQuery {
  const filters: ServerGridFilter[] = []
  const filterGroups: ServerGridFilterGroup[] = []

  for (const [columnId, model] of Object.entries(filterModel)) {
    if (!isServerGridField(columnId)) continue
    if (isCombined(model)) {
      const conditions = model.conditions
        .map((condition) => toServerFilter(columnId, condition))
        .filter((item): item is ServerGridFilter => item !== null)
      if (conditions.length) {
        filterGroups.push({ logic: model.operator === 'OR' ? 'or' : 'and', filters: conditions })
      }
    } else {
      const filter = toServerFilter(columnId, model as AgSimpleModel)
      if (filter) filters.push(filter)
    }
  }

  const pageSize = Math.max(1, endRow - startRow)
  return {
    page: Math.floor(startRow / pageSize),
    pageSize,
    search,
    sort: sortModel
      .filter((item) => isServerGridField(item.colId) && (item.sort === 'asc' || item.sort === 'desc'))
      .map((item) => ({
        field: item.colId as ServerGridField,
        direction: item.sort as 'asc' | 'desc',
      })),
    filters,
    filterGroups,
  }
}
