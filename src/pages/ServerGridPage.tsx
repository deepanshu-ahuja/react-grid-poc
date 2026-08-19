import { Suspense } from 'react'
import { Alert, Box, CircularProgress, Paper, Stack, Typography } from '@mui/material'
import { GridToolbar } from '../components/GridToolbar'
import { GridPreferenceControls } from '../grid-preferences/GridPreferenceControls'
import type { GridPreferenceKey } from '../grid-preferences/gridPreferenceContract'
import { useGridPreference } from '../grid-preferences/useGridPreference'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { serverGridAdapters, type ServerGridType } from '../grids/serverGridRegistry'

interface ServerGridPageProps {
  grid: ServerGridType
}

/** Render the server-backed implementation for the library selected in App. */
export function ServerGridPage({ grid }: ServerGridPageProps) {
  const gridKey: GridPreferenceKey = grid === 'mui' ? 'employees-mui-server' : 'employees-ag-server'
  const preference = useGridPreference(gridKey)
  const searchInput = preference.state.search
  const search = useDebouncedValue(searchInput.trim(), 350)
  const ActiveGrid = serverGridAdapters[grid].component

  return (
    <Paper className="grid-card" elevation={0}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" gap={2} p={2} borderBottom="1px solid" borderColor="divider">
        <Box>
          <Typography fontWeight={800}>{serverGridAdapters[grid].label}</Typography>
          <Typography variant="caption" color="text.secondary">Server-side: request only the rows required by the current view.</Typography>
        </Box>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} alignItems={{ xs: 'stretch', md: 'center' }}>
          <GridToolbar value={searchInput} onChange={(value) => preference.update({ search: value })} />
          <GridPreferenceControls
            status={preference.status}
            loadError={preference.loadError}
            isResetting={preference.isResetting}
            onReset={preference.reset}
          />
        </Stack>
      </Stack>
      <Alert severity="info" sx={{ borderRadius: 0 }}>
        Only requested rows reach the browser. MongoDB handles search, filters, sorting, and pagination; checkbox intent stays local until a bulk action is submitted.
      </Alert>
      {!preference.isReady ? (
        <Box className="state"><CircularProgress /><Typography>Loading saved view…</Typography></Box>
      ) : (
        <Suspense fallback={<Box className="state"><CircularProgress /><Typography>Loading server grid adapter…</Typography></Box>}>
          <ActiveGrid
            key={`${gridKey}-${preference.resetVersion}`}
            search={search}
            initialGridState={preference.state.gridState}
            onGridStateChange={(gridState) => preference.update({ gridState })}
          />
        </Suspense>
      )}
    </Paper>
  )
}
