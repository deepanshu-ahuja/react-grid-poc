import { useRef } from 'react'
import { Box } from '@mui/material'
import { DataGrid, useGridApiRef, type GridColDef, type GridRowSelectionModel } from '@mui/x-data-grid'
import { StatusBadge } from '../../components/StatusBadge'
import { useDeferredGridStateChange } from '../../grid-preferences/useDeferredGridStateChange'
import type { Employee } from '../../types/employee'
import type { EmployeeGridProps } from '../shared/clientGridContract'
import { employeeColumns, formatSalary } from '../shared/employeeColumns'
import { sanitizeMuiGridState, toMuiInitialState } from './muiGridPreferenceAdapter'

// Convert shared domain metadata into MUI's native column definitions here.
const columns: GridColDef<Employee>[] = employeeColumns.map((column) => {
  const base = { field: column.field, headerName: column.headerName, minWidth: column.minWidth, flex: column.flex }
  if (column.kind === 'number') return { ...base, type: 'number', valueFormatter: (value: number) => formatSalary(value) }
  if (column.kind === 'date') return { ...base, type: 'date', valueGetter: (value: string) => new Date(value) }
  if (column.kind === 'status') return { ...base, renderCell: ({ value }) => <StatusBadge status={value} /> }
  return base
})

export function MuiClientEmployeeGrid({
  rows,
  search,
  selectedIds,
  onSelectionChange,
  initialGridState,
  onGridStateChange,
}: EmployeeGridProps) {
  const apiRef = useGridApiRef()
  // `initialState` is intentionally immutable after mount. Reset view remounts
  // the adapter with a new key when defaults need to be applied.
  const restoredStateRef = useRef(toMuiInitialState(initialGridState))
  const restoredState = restoredStateRef.current
  const lastSavedStateRef = useRef(JSON.stringify(initialGridState))
  const notifyGridStateChange = useDeferredGridStateChange(onGridStateChange)
  // This client grid receives all rows once, so global search happens locally.
  const filtered = rows.filter((row) => Object.values(row).some((value) => (
    String(value).toLowerCase().includes(search.toLowerCase())
  )))
  const selectionModel: GridRowSelectionModel = { type: 'include', ids: new Set(selectedIds) }

  return (
    <Box sx={{ height: 610, width: '100%' }}>
      <DataGrid
        apiRef={apiRef}
        rows={filtered}
        columns={columns}
        pagination
        initialState={restoredState.pagination
          ? restoredState
          : { ...restoredState, pagination: { paginationModel: { pageSize: 10 } } }}
        onStateChange={() => {
          if (!apiRef.current) return
          const state = sanitizeMuiGridState(apiRef.current.exportState())
          const serialized = JSON.stringify(state)
          if (serialized === lastSavedStateRef.current) return
          lastSavedStateRef.current = serialized
          notifyGridStateChange(state)
        }}
        pageSizeOptions={[5, 10, 20]}
        checkboxSelection
        disableRowSelectionExcludeModel
        keepNonExistentRowsSelected
        rowSelectionModel={selectionModel}
        onRowSelectionModelChange={(model) => onSelectionChange(new Set([...model.ids].map(Number)))}
        disableRowSelectionOnClick
        showToolbar
      />
    </Box>
  )
}
