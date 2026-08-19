import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ColDef, GridApi, GridReadyEvent, SelectionChangedEvent, StateUpdatedEvent } from 'ag-grid-community'
import { AllCommunityModule, ModuleRegistry, themeQuartz } from 'ag-grid-community'
import { AgGridReact } from 'ag-grid-react'
import { StatusBadge } from '../../components/StatusBadge'
import { useDeferredGridStateChange } from '../../grid-preferences/useDeferredGridStateChange'
import type { Employee } from '../../types/employee'
import type { EmployeeGridProps } from '../shared/clientGridContract'
import { employeeColumns, formatDate, formatSalary } from '../shared/employeeColumns'
import { sanitizeAgGridState, toAgInitialState } from './agGridPreferenceAdapter'
import { AgGridViewToolbar } from './AgGridViewToolbar'

ModuleRegistry.registerModules([AllCommunityModule])

export function AgClientEmployeeGrid({
  rows,
  search,
  selectedIds,
  onSelectionChange,
  initialGridState,
  onGridStateChange,
}: EmployeeGridProps) {
  const apiRef = useRef<GridApi<Employee> | null>(null)
  const [gridApi, setGridApi] = useState<GridApi<Employee> | null>(null)
  const restoredStateRef = useRef(toAgInitialState(initialGridState))
  const restoredState = restoredStateRef.current
  const lastSavedStateRef = useRef(JSON.stringify(initialGridState))
  const notifyGridStateChange = useDeferredGridStateChange(onGridStateChange)
  // Convert shared domain metadata into AG Grid's native ColDef objects here.
  const columns = useMemo<ColDef<Employee>[]>(() => employeeColumns.map((column) => {
    const base: ColDef<Employee> = {
      field: column.field,
      headerName: column.headerName,
      minWidth: column.minWidth,
      flex: column.flex,
    }
    if (column.kind === 'number') return { ...base, valueFormatter: ({ value }) => formatSalary(Number(value)) }
    if (column.kind === 'date') return { ...base, valueFormatter: ({ value }) => formatDate(String(value)) }
    if (column.kind === 'status') {
      return { ...base, cellRenderer: ({ value }: { value: Employee['status'] }) => <StatusBadge status={value} /> }
    }
    return base
  }), [])
  const defaultColDef = useMemo<ColDef>(() => ({
    flex: 1,
    minWidth: 120,
    sortable: true,
    filter: true,
    floatingFilter: true,
    resizable: true,
  }), [])
  const rowSelection = useMemo(() => ({
    mode: 'multiRow' as const,
    selectAll: 'filtered' as const,
    enableClickSelection: true,
  }), [])

  // AG stores selection inside GridApi; synchronize it only with AG's own
  // page-level state. MUI has an independent selected-ID set.
  const syncSelection = useCallback(() => {
    apiRef.current?.forEachNode((node) => {
      const shouldSelect = node.data ? selectedIds.has(node.data.id) : false
      if (node.isSelected() !== shouldSelect) node.setSelected(shouldSelect, false, 'api')
    })
  }, [selectedIds])

  useEffect(syncSelection, [syncSelection, rows])

  const gridReady = (event: GridReadyEvent<Employee>) => {
    apiRef.current = event.api
    setGridApi(event.api)
    syncSelection()
  }

  const selectionChanged = (event: SelectionChangedEvent<Employee>) => {
    if (event.source === 'api') return
    onSelectionChange(new Set(event.api.getSelectedRows().map(({ id }) => id)))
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
      <AgGridViewToolbar api={gridApi} />
      <div style={{ height: 610, width: '100%' }}>
        <AgGridReact<Employee>
        theme={themeQuartz}
        rowData={rows}
        columnDefs={columns}
        defaultColDef={defaultColDef}
        initialState={restoredState}
        quickFilterText={search}
        getRowId={({ data }) => String(data.id)}
        rowSelection={rowSelection}
        onGridReady={gridReady}
        onSelectionChanged={selectionChanged}
        onStateUpdated={stateUpdated}
        pagination
        paginationPageSize={10}
        paginationPageSizeSelector={[5, 10, 20]}
        animateRows
        />
      </div>
    </>
  )
}
