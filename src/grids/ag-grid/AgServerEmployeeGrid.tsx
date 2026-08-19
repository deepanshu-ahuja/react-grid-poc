import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Box } from '@mui/material'
import type {
  ColDef,
  GridApi,
  GridReadyEvent,
  IDatasource,
  IGetRowsParams,
  RowSelectedEvent,
  SelectionColumnDef,
  StateUpdatedEvent,
} from 'ag-grid-community'
import { AllCommunityModule, ModuleRegistry, themeQuartz } from 'ag-grid-community'
import { AgGridReact } from 'ag-grid-react'
import { ServerGridActions } from '../../components/ServerGridActions'
import { ServerSelectionHeaderCheckbox } from '../../components/ServerSelectionHeaderCheckbox'
import { ServerSelectionToolbar } from '../../components/ServerSelectionToolbar'
import { StatusBadge } from '../../components/StatusBadge'
import { useDeferredGridStateChange } from '../../grid-preferences/useDeferredGridStateChange'
import { useAllEmployeesCount } from '../../hooks/useAllEmployeesCount'
import { useServerSelectionController } from '../../hooks/useServerSelectionController'
import { queryServerEmployees } from '../../services/serverGridApi'
import type { Employee } from '../../types/employee'
import { employeeColumns, formatDate, formatSalary } from '../shared/employeeColumns'
import { selectionHeaderLabel } from '../shared/selectionScope'
import {
  emptyServerScope,
  isServerRowSelected,
  type ServerEmployeeGridProps,
  type ServerGridScope,
  type ServerSelectionScope,
} from '../shared/serverGridContract'
import { agModelsToServerQuery } from './agServerQueryAdapter'
import {
  infiniteInitialRowCount,
  sanitizeAgGridState,
  toAgInitialState,
} from './agGridPreferenceAdapter'
import { AgGridViewToolbar } from './AgGridViewToolbar'

ModuleRegistry.registerModules([AllCommunityModule])

interface AgSelectionHeaderParams {
  checked: boolean
  indeterminate: boolean
  disabled: boolean
  label: string
  onChange: (checked: boolean) => void
}

function AgSelectionHeader(props: AgSelectionHeaderParams) {
  return <ServerSelectionHeaderCheckbox {...props} />
}

export function AgServerEmployeeGrid({
  search,
  initialGridState,
  onGridStateChange,
}: ServerEmployeeGridProps) {
  const apiRef = useRef<GridApi<Employee> | null>(null)
  const [gridApi, setGridApi] = useState<GridApi<Employee> | null>(null)
  const restoredStateRef = useRef(toAgInitialState(initialGridState))
  const restoredState = restoredStateRef.current
  const restoredInitialRowCount = infiniteInitialRowCount(restoredState)
  const lastSavedStateRef = useRef(JSON.stringify(initialGridState))
  const notifyGridStateChange = useDeferredGridStateChange(onGridStateChange)
  const [selectionScope, setSelectionScope] = useState<ServerSelectionScope>('page')
  const [pageIds, setPageIds] = useState<number[]>([])
  const [pageRows, setPageRows] = useState<Employee[]>([])
  const [queryScope, setQueryScope] = useState<ServerGridScope>(() => emptyServerScope(search))
  const [total, setTotal] = useState(0)
  const [error, setError] = useState(false)
  const allEmployeesCount = useAllEmployeesCount(selectionScope === 'all')
  const selectionController = useServerSelectionController({
    scope: selectionScope,
    onScopeChange: setSelectionScope,
    pageIds,
    filteredTotal: total,
    allTotal: allEmployeesCount.data ?? 0,
    filteredQuery: queryScope,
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
  const selectionRef = useRef(selection)

  const columns = useMemo<ColDef<Employee>[]>(() => employeeColumns.map((column) => {
    const base: ColDef<Employee> = {
      field: column.field,
      headerName: column.headerName,
      minWidth: column.minWidth,
      flex: column.flex,
      filter: column.kind === 'number'
        ? 'agNumberColumnFilter'
        : column.kind === 'date'
          ? 'agDateColumnFilter'
          : 'agTextColumnFilter',
      filterParams: { debounceMs: 350 },
    }
    if (column.kind === 'number') return { ...base, valueFormatter: ({ value }) => formatSalary(Number(value)) }
    if (column.kind === 'date') {
      return { ...base, cellDataType: 'dateString', valueFormatter: ({ value }) => formatDate(String(value)) }
    }
    if (column.kind === 'status') {
      return { ...base, cellRenderer: ({ value }: { value: Employee['status'] }) => <StatusBadge status={value} /> }
    }
    return base
  }), [])
  const defaultColDef = useMemo<ColDef>(() => ({
    flex: 1,
    minWidth: 120,
    sortable: true,
    floatingFilter: true,
    resizable: true,
  }), [])
  // Infinite Row Model cannot infer unloaded rows. Native row checkboxes remain,
  // while our scoped header represents page/filter/all selection intent.
  const rowSelection = useMemo(() => ({
    mode: 'multiRow' as const,
    headerCheckbox: false,
    enableClickSelection: true,
  }), [])
  const selectionColumnDef = useMemo<SelectionColumnDef>(() => ({
    width: 52,
    minWidth: 52,
    maxWidth: 52,
    resizable: false,
    sortable: false,
    headerComponent: AgSelectionHeader,
    headerComponentParams: {
      ...headerState,
      label: selectionHeaderLabel(selectionScope),
      onChange: toggleHeader,
    } satisfies AgSelectionHeaderParams,
  }), [headerState, selectionScope, toggleHeader])

  const syncLoadedSelection = useCallback(() => {
    apiRef.current?.forEachNode((node) => {
      if (!node.data) return
      const shouldSelect = isServerRowSelected(selectionRef.current, node.data.id)
      if (node.isSelected() !== shouldSelect) node.setSelected(shouldSelect, false, 'api')
    })
  }, [])

  useEffect(() => {
    selectionRef.current = selection
    syncLoadedSelection()
  }, [selection, syncLoadedSelection])

  const updateCurrentPageIds = useCallback(() => {
    const api = apiRef.current
    if (!api) return
    const start = api.paginationGetCurrentPage() * api.paginationGetPageSize()
    const end = start + api.paginationGetPageSize()
    const pageEntries: Array<{ index: number; row: Employee }> = []
    api.forEachNode((node) => {
      if (node.data && node.rowIndex !== null && node.rowIndex >= start && node.rowIndex < end) {
        pageEntries.push({ index: node.rowIndex, row: node.data })
      }
    })
    pageEntries.sort((left, right) => left.index - right.index)
    const rows = pageEntries.map(({ row }) => row)
    const ids = rows.map(({ id }) => id)
    setPageIds((current) => (
      current.length === ids.length && current.every((id, index) => id === ids[index]) ? current : ids
    ))
    setPageRows(rows)
  }, [])

  const modelUpdated = useCallback(() => {
    updateCurrentPageIds()
    syncLoadedSelection()
  }, [syncLoadedSelection, updateCurrentPageIds])

  useEffect(() => {
    apiRef.current?.refreshHeader()
  }, [selectionColumnDef])

  const datasource = useMemo<IDatasource>(() => ({
    getRows: async (params: IGetRowsParams) => {
      // This is the AG -> neutral payload boundary. Express sees only `request`.
      const request = agModelsToServerQuery(
        params.startRow,
        params.endRow,
        params.sortModel,
        params.filterModel,
        search,
      )
      const nextScope: ServerGridScope = {
        search: request.search,
        sort: request.sort,
        filters: request.filters,
        filterGroups: request.filterGroups,
      }
      setQueryScope(nextScope)

      try {
        // AG Grid already caches loaded blocks, so a normal service call is
        // sufficient here and avoids a second TanStack Query cache layer.
        const response = await queryServerEmployees(request)
        setTotal(response.total)
        setError(false)
        params.successCallback(response.rows, response.total)
        window.setTimeout(modelUpdated, 0)
      } catch {
        setError(true)
        params.failCallback()
      }
    },
  }), [modelUpdated, search])

  useEffect(() => {
    clearSelection()
    setQueryScope(emptyServerScope(search))
    setPageIds([])
    setPageRows([])
    apiRef.current?.setGridOption('datasource', datasource)
  }, [clearSelection, datasource, search])

  const gridReady = (event: GridReadyEvent<Employee>) => {
    apiRef.current = event.api
    setGridApi(event.api)
    event.api.setGridOption('datasource', datasource)
    window.setTimeout(modelUpdated, 0)
  }

  const rowSelected = (event: RowSelectedEvent<Employee>) => {
    if (event.source === 'api' || !event.data) return
    const selected = event.node.isSelected() === true
    setSelection((current) => {
      const ids = new Set(current.ids)
      if (current.mode === 'include') {
        if (selected) ids.add(event.data!.id)
        else ids.delete(event.data!.id)
      } else if (selected) {
        ids.delete(event.data!.id)
      } else {
        ids.add(event.data!.id)
      }
      return { ...current, ids }
    })
  }

  const criteriaChanged = () => {
    clearSelection()
    setError(false)
  }

  const stateUpdated = (event: StateUpdatedEvent<Employee>) => {
    const state = sanitizeAgGridState(event.state)
    const serialized = JSON.stringify(state)
    if (serialized === lastSavedStateRef.current) return
    lastSavedStateRef.current = serialized
    notifyGridStateChange(state)
  }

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
        rows={pageRows}
        selectedCount={selectedCount}
        selection={selection}
        selectionQuery={selectionQuery}
        onClearSelection={clearSelection}
        onDataChanged={() => apiRef.current?.purgeInfiniteCache()}
      />
      {error && (
        <Box px={2} pt={2}>
          <Alert severity="error" action={<button onClick={() => apiRef.current?.refreshInfiniteCache()}>Retry</button>}>
            The server could not load this AG Grid block.
          </Alert>
        </Box>
      )}
      <AgGridViewToolbar api={gridApi} />
      <Box sx={{ height: 610, width: '100%', p: { xs: 1, md: 2 } }}>
        <AgGridReact<Employee>
          theme={themeQuartz}
          columnDefs={columns}
          defaultColDef={defaultColDef}
          initialState={restoredState}
          rowModelType="infinite"
          datasource={datasource}
          // Block size must be at least the largest pagination page size.
          cacheBlockSize={50}
          maxBlocksInCache={5}
          infiniteInitialRowCount={restoredInitialRowCount}
          blockLoadDebounceMillis={100}
          maxConcurrentDatasourceRequests={2}
          getRowId={({ data }) => String(data.id)}
          rowSelection={rowSelection}
          selectionColumnDef={selectionColumnDef}
          onGridReady={gridReady}
          onRowSelected={rowSelected}
          onModelUpdated={modelUpdated}
          onPaginationChanged={modelUpdated}
          onSortChanged={criteriaChanged}
          onFilterChanged={criteriaChanged}
          onStateUpdated={stateUpdated}
          pagination
          paginationPageSize={10}
          paginationPageSizeSelector={[5, 10, 20, 50]}
          animateRows
        />
      </Box>
    </>
  )
}
