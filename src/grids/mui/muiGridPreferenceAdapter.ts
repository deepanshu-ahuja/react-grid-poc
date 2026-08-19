import type { GridInitialState } from '@mui/x-data-grid'

export function toMuiInitialState(state: Record<string, unknown>): GridInitialState {
  const saved = state as GridInitialState
  return {
    ...saved,
    pagination: saved.pagination?.paginationModel
      ? { paginationModel: saved.pagination.paginationModel }
      : undefined,
  }
}

/** Keep only durable view settings; never persist rows or row selection. */
export function sanitizeMuiGridState(state: GridInitialState): Record<string, unknown> {
  // `rowCount` and internal pagination metadata describe the currently loaded
  // response, not a user preference. Restoring a stale zero can hide server rows.
  const pagination = state.pagination?.paginationModel
    ? { paginationModel: state.pagination.paginationModel }
    : undefined
  const durableState: GridInitialState = {
    columns: state.columns,
    sorting: state.sorting,
    filter: state.filter,
    pagination,
    density: state.density,
    scroll: state.scroll,
  }
  return JSON.parse(JSON.stringify(durableState)) as Record<string, unknown>
}
