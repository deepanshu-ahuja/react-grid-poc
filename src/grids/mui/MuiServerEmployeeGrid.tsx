import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Alert, Box } from '@mui/material'
import {
  DataGrid,
  GRID_CHECKBOX_SELECTION_COL_DEF,
  useGridApiRef,
  type GridColDef,
  type GridFilterModel,
  type GridPaginationModel,
  type GridRowSelectionModel,
  type GridSortModel,
} from '@mui/x-data-grid'
import { ServerGridActions } from '../../components/ServerGridActions'
import { ServerSelectionHeaderCheckbox } from '../../components/ServerSelectionHeaderCheckbox'
import { ServerSelectionToolbar } from '../../components/ServerSelectionToolbar'
import { StatusBadge } from '../../components/StatusBadge'
import { useDeferredGridStateChange } from '../../grid-preferences/useDeferredGridStateChange'
import { useAllEmployeesCount } from '../../hooks/useAllEmployeesCount'
import { useServerSelectionController } from '../../hooks/useServerSelectionController'
import { queryServerEmployees, serverEmployeeKeys } from '../../services/serverGridApi'
import type { Employee } from '../../types/employee'
import { employeeColumns, formatSalary } from '../shared/employeeColumns'
import { selectionHeaderLabel } from '../shared/selectionScope'
import type { ServerEmployeeGridProps, ServerSelectionScope } from '../shared/serverGridContract'
import { muiModelsToServerQuery } from './muiServerQueryAdapter'
import { sanitizeMuiGridState, toMuiInitialState } from './muiGridPreferenceAdapter'

// These are MUI-only definitions. The backend never receives a GridColDef.
const employeeGridColumns: GridColDef<Employee>[] = employeeColumns.map((column) => {
  const base = { field: column.field, headerName: column.headerName, minWidth: column.minWidth, flex: column.flex }
  if (column.kind === 'number') return { ...base, type: 'number', valueFormatter: (value: number) => formatSalary(value) }
  if (column.kind === 'date') return { ...base, type: 'date', valueGetter: (value: string) => new Date(value) }
  if (column.kind === 'status') return { ...base, renderCell: ({ value }) => <StatusBadge status={value} /> }
  return base
})

export function MuiServerEmployeeGrid({
  search,
  initialGridState,
  onGridStateChange,
}: ServerEmployeeGridProps) {
  const apiRef = useGridApiRef()
  const restoredStateRef = useRef(toMuiInitialState(initialGridState))
  const restoredState = restoredStateRef.current
  const restoredPageSize = restoredState.pagination?.paginationModel?.pageSize
  const [paginationModel, setPaginationModel] = useState<GridPaginationModel>({
    page: Math.max(0, restoredState.pagination?.paginationModel?.page ?? 0),
    pageSize: [5, 10, 20, 50].includes(restoredPageSize ?? 10) ? restoredPageSize ?? 10 : 10,
  })
  const [sortModel, setSortModel] = useState<GridSortModel>(restoredState.sorting?.sortModel ?? [])
  const [filterModel, setFilterModel] = useState<GridFilterModel>(restoredState.filter?.filterModel ?? { items: [] })
  const [selectionScope, setSelectionScope] = useState<ServerSelectionScope>('page')
  const lastSavedStateRef = useRef(JSON.stringify(initialGridState))
  const firstSearchEffectRef = useRef(true)
  const notifyGridStateChange = useDeferredGridStateChange(onGridStateChange)

  // This is the MUI -> neutral payload boundary. Express sees only `query`.
  const query = useMemo(
    () => muiModelsToServerQuery(paginationModel, sortModel, filterModel, search),
    [filterModel, paginationModel, search, sortModel],
  )
  const scope = useMemo(() => ({
    search: query.search,
    sort: query.sort,
    filters: query.filters,
    filterGroups: query.filterGroups,
  }), [query])

  const employees = useQuery({
    queryKey: serverEmployeeKeys.page('mui', query),
    queryFn: () => queryServerEmployees(query),
    placeholderData: (previous) => previous,
    staleTime: 15_000,
  })
  const allEmployeesCount = useAllEmployeesCount(selectionScope === 'all')
  const pageIds = useMemo(
    () => employees.isFetching ? [] : (employees.data?.rows ?? []).map(({ id }) => id),
    [employees.data?.rows, employees.isFetching],
  )
  const selectionController = useServerSelectionController({
    scope: selectionScope,
    onScopeChange: setSelectionScope,
    pageIds,
    filteredTotal: employees.data?.total ?? 0,
    allTotal: allEmployeesCount.data ?? 0,
    filteredQuery: scope,
  })
  const {
    selection,
    selectionQuery,
    selectedCount,
    scopeTotal,
    headerState,
    setSelection,
    changeScope,
    toggleHeader,
    clearSelection,
  } = selectionController
  const columns = useMemo<GridColDef<Employee>[]>(() => [
    {
      ...GRID_CHECKBOX_SELECTION_COL_DEF,
      renderHeader: () => (
        <ServerSelectionHeaderCheckbox
          {...headerState}
          label={selectionHeaderLabel(selectionScope)}
          onChange={toggleHeader}
        />
      ),
    },
    ...employeeGridColumns,
  ], [headerState, selectionScope, toggleHeader])
  // Server sort/filter/pagination are controlled above. Only layout state is
  // passed as MUI initial state to avoid restoring stale response metadata.
  const layoutInitialState = useMemo(() => ({
    columns: restoredState.columns,
    density: restoredState.density,
    scroll: restoredState.scroll,
  }), [restoredState.columns, restoredState.density, restoredState.scroll])

  useEffect(() => {
    // Do not overwrite a restored page on the initial saved-search render.
    if (firstSearchEffectRef.current) {
      firstSearchEffectRef.current = false
      return
    }
    setPaginationModel((current) => ({ ...current, page: 0 }))
    clearSelection()
  }, [clearSelection, search])

  const changeFilters = (model: GridFilterModel) => {
    setFilterModel(model)
    setPaginationModel((current) => ({ ...current, page: 0 }))
    clearSelection()
  }

  const changeSort = (model: GridSortModel) => {
    setSortModel(model)
    setPaginationModel((current) => ({ ...current, page: 0 }))
    clearSelection()
  }

  const selectionModel: GridRowSelectionModel = { type: selection.mode, ids: new Set(selection.ids) }

  return (
    <>
      <ServerSelectionToolbar
        scope={selectionScope}
        selectedCount={selectedCount}
        scopeTotal={scopeTotal}
        allCountLoading={allEmployeesCount.isFetching}
        onScopeChange={changeScope}
        onClear={clearSelection}
      />
      <ServerGridActions
        rows={employees.data?.rows ?? []}
        selectedCount={selectedCount}
        selection={selection}
        selectionQuery={selectionQuery}
        onClearSelection={clearSelection}
        onDataChanged={() => { void employees.refetch() }}
      />
      {employees.isError && (
        <Box px={2} pt={2}>
          <Alert severity="error" action={<button onClick={() => employees.refetch()}>Retry</button>}>
            The server could not load this MUI page.
          </Alert>
        </Box>
      )}
      {employees.isPending ? (
        <Box className="state"><span>Loading MUI server rows…</span></Box>
      ) : (
      <Box sx={{ height: 610, width: '100%', p: { xs: 1, md: 2 } }}>
        <DataGrid
          apiRef={apiRef}
          rows={employees.data?.rows ?? []}
          rowCount={employees.data?.total ?? 0}
          columns={columns}
          loading={employees.isFetching}
          initialState={layoutInitialState}
          onStateChange={() => {
            if (!apiRef.current) return
            const state = sanitizeMuiGridState(apiRef.current.exportState())
            const serialized = JSON.stringify(state)
            if (serialized === lastSavedStateRef.current) return
            lastSavedStateRef.current = serialized
            notifyGridStateChange(state)
          }}
          pagination
          paginationMode="server"
          paginationModel={paginationModel}
          onPaginationModelChange={setPaginationModel}
          pageSizeOptions={[5, 10, 20, 50]}
          sortingMode="server"
          sortModel={sortModel}
          onSortModelChange={changeSort}
          filterMode="server"
          filterModel={filterModel}
          onFilterModelChange={changeFilters}
          checkboxSelection
          disableRowSelectionExcludeModel
          keepNonExistentRowsSelected
          rowSelectionModel={selectionModel}
          onRowSelectionModelChange={(model) => setSelection({
            mode: model.type,
            ids: new Set([...model.ids].map(Number)),
          })}
          disableRowSelectionOnClick
          showToolbar
        />
      </Box>
      )}
    </>
  )
}
