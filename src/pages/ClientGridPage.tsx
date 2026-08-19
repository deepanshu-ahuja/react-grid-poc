import { Suspense, useState } from 'react'
import { Alert, Box, CircularProgress, Paper, Stack, Typography } from '@mui/material'
import { ClientGridActions } from '../components/ClientGridActions'
import { GridToolbar } from '../components/GridToolbar'
import { GridPreferenceControls } from '../grid-preferences/GridPreferenceControls'
import type { GridPreferenceKey } from '../grid-preferences/gridPreferenceContract'
import { useGridPreference } from '../grid-preferences/useGridPreference'
import { gridAdapters, type GridType } from '../grids/clientGridRegistry'
import { useEmployees } from '../hooks/useEmployees'
import { gridDataSource } from '../services/employeeApi'

interface ClientGridPageProps {
  grid: GridType
}

/** Render the fetch-once implementation for the library selected in App. */
export function ClientGridPage({ grid }: ClientGridPageProps) {
  const gridKey: GridPreferenceKey = grid === 'mui' ? 'employees-mui-client' : 'employees-ag-client'
  const preference = useGridPreference(gridKey)
  // This demo can switch libraries, but each adapter keeps an independent
  // selection just as it would when copied into a real one-library project.
  const [selectionByGrid, setSelectionByGrid] = useState<Record<GridType, Set<number>>>(() => ({
    mui: new Set(),
    ag: new Set(),
  }))
  const { data = [], isPending, isError, refetch } = useEmployees()
  const ActiveGrid = gridAdapters[grid].component
  const search = preference.state.search
  const selectedIds = selectionByGrid[grid]
  const updateSelection = (ids: Set<number>) => {
    setSelectionByGrid((current) => ({ ...current, [grid]: ids }))
  }
  const clearSelection = () => updateSelection(new Set())

  return (
    <Paper className="grid-card" elevation={0}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" gap={2} p={2} borderBottom="1px solid" borderColor="divider">
        <Box>
          <Typography fontWeight={800}>{gridAdapters[grid].label}</Typography>
          <Typography variant="caption" color="text.secondary">Client-side: fetch all rows once, then process them in the browser.</Typography>
        </Box>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} alignItems={{ xs: 'stretch', md: 'center' }}>
          <GridToolbar value={search} onChange={(value) => preference.update({ search: value })} />
          <GridPreferenceControls
            status={preference.status}
            loadError={preference.loadError}
            isResetting={preference.isResetting}
            onReset={preference.reset}
          />
        </Stack>
      </Stack>
      <ClientGridActions rows={data} selectedIds={selectedIds} onClearSelection={clearSelection} backendEnabled={gridDataSource === 'api'} />
      {(isPending || !preference.isReady) && <Box className="state"><CircularProgress /><Typography>Loading employees and saved view…</Typography></Box>}
      {isError && <Box p={3}><Alert severity="error" action={<button onClick={() => refetch()}>Retry</button>}>Could not load employees.</Alert></Box>}
      {!isPending && !isError && preference.isReady && (
        <Box p={{ xs: 1, md: 2 }}>
          <Suspense fallback={<Box className="state"><CircularProgress /><Typography>Loading grid adapter…</Typography></Box>}>
            <ActiveGrid
              key={`${gridKey}-${preference.resetVersion}`}
              rows={data}
              search={search}
              selectedIds={selectedIds}
              onSelectionChange={updateSelection}
              initialGridState={preference.state.gridState}
              onGridStateChange={(gridState) => preference.update({ gridState })}
            />
          </Suspense>
        </Box>
      )}
    </Paper>
  )
}
