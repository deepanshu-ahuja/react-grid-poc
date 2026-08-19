import type { GridState } from 'ag-grid-community'

export function toAgInitialState(state: Record<string, unknown>): GridState {
  return state as GridState
}

/** Keep view configuration but deliberately omit row/cell selection and caches. */
export function sanitizeAgGridState(state: GridState): Record<string, unknown> {
  const durableState: GridState = {
    version: state.version,
    columnGroup: state.columnGroup,
    columnOrder: state.columnOrder,
    columnPinning: state.columnPinning,
    columnSizing: state.columnSizing,
    columnVisibility: state.columnVisibility,
    filter: state.filter,
    pagination: state.pagination,
    sideBar: state.sideBar,
    sort: state.sort,
    partialColumnState: true,
  }
  return JSON.parse(JSON.stringify(durableState)) as Record<string, unknown>
}

export function infiniteInitialRowCount(state: GridState, defaultPageSize = 10) {
  const page = state.pagination?.page ?? 0
  const pageSize = state.pagination?.pageSize ?? defaultPageSize
  return Math.max(1, (page + 1) * pageSize)
}
