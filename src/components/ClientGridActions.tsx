import { useState, type ChangeEvent } from 'react'
import DownloadRounded from '@mui/icons-material/DownloadRounded'
import FileUploadRounded from '@mui/icons-material/FileUploadRounded'
import PlaylistAddCheckRounded from '@mui/icons-material/PlaylistAddCheckRounded'
import {
  Alert, Box, Button, MenuItem, Select, Snackbar, Stack, Typography,
} from '@mui/material'
import { useBulkCreateEmployees, useBulkUpdateEmployeeStatus } from '../hooks/useEmployeeCrud'
import { exportEmployeesCsv, parseEmployeeCsv } from '../utils/employeeCsv'
import type { Employee, EmployeeStatus } from '../types/employee'

interface Props {
  rows: Employee[]
  selectedIds: Set<number>
  onClearSelection: () => void
  backendEnabled: boolean
}

export function ClientGridActions({ rows, selectedIds, onClearSelection, backendEnabled }: Props) {
  const [status, setStatus] = useState<EmployeeStatus>('Active')
  const [notice, setNotice] = useState<{ text: string; severity: 'success' | 'error' } | null>(null)
  const bulkStatus = useBulkUpdateEmployeeStatus()
  const bulkCreate = useBulkCreateEmployees()
  const selectedRows = rows.filter(({ id }) => selectedIds.has(id))
  // Send explicit IDs because these grids already have every row in memory.
  // Future server-side grids will use the include/exclude selection contract.
  const applyStatus = () => bulkStatus.mutate({ ids: [...selectedIds], status }, {
    onSuccess: ({ matched, modified }) => {
      setNotice({
        severity: 'success',
        text: matched === 0
          ? 'No selected employees were found in MongoDB.'
          : modified
          ? `Changed ${modified} of ${matched} matched employee${matched === 1 ? '' : 's'} to ${status}.`
          : `No changes needed; ${matched} matched employee${matched === 1 ? ' already has' : 's already have'} status ${status}.`,
      })
      onClearSelection()
    },
    onError: (error) => setNotice({ severity: 'error', text: error instanceof Error ? error.message : 'Status update failed' }),
  })

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    // Reset the native input so selecting the same corrected file fires again.
    event.target.value = ''
    if (!file) return
    try {
      const employees = parseEmployeeCsv(await file.text())
      bulkCreate.mutate(employees, {
        onSuccess: ({ created }) => setNotice({ severity: 'success', text: `Imported ${created} employee${created === 1 ? '' : 's'}.` }),
        onError: (error) => setNotice({ severity: 'error', text: error instanceof Error ? error.message : 'CSV upload failed' }),
      })
    } catch (error) {
      setNotice({ severity: 'error', text: error instanceof Error ? error.message : 'Could not read the CSV file' })
    }
  }

  return (
    <Box px={2} py={1.5} borderBottom="1px solid" borderColor="divider">
      <Stack direction={{ xs: 'column', lg: 'row' }} gap={1.5} alignItems={{ xs: 'stretch', lg: 'center' }}>
        <Stack direction="row" gap={1} alignItems="center" flexWrap="wrap">
          <PlaylistAddCheckRounded color={selectedIds.size ? 'primary' : 'disabled'} />
          <Typography fontWeight={700}>{selectedIds.size} selected</Typography>
          <Select size="small" value={status} onChange={(event) => setStatus(event.target.value as EmployeeStatus)} disabled={!selectedIds.size || !backendEnabled}>
            {['Active', 'On leave', 'Inactive'].map((value) => <MenuItem key={value} value={value}>{value}</MenuItem>)}
          </Select>
          <Button variant="contained" size="small" onClick={applyStatus} disabled={!selectedIds.size || !backendEnabled || bulkStatus.isPending}>Apply status</Button>
          <Button size="small" onClick={onClearSelection} disabled={!selectedIds.size}>Clear</Button>
        </Stack>
        <Box flex={1} />
        <Stack direction="row" gap={1} flexWrap="wrap">
          <Button size="small" startIcon={<DownloadRounded />} onClick={() => exportEmployeesCsv(rows, 'employees-all.csv')} disabled={!rows.length}>Export loaded</Button>
          <Button size="small" startIcon={<DownloadRounded />} onClick={() => exportEmployeesCsv(selectedRows, 'employees-selected.csv')} disabled={!selectedRows.length}>Export selected</Button>
          <Button size="small" component="a" href="/employee-import-template.csv" download startIcon={<DownloadRounded />}>CSV template</Button>
          <Button size="small" component="a" href="/employee-import-sample.csv" download startIcon={<DownloadRounded />}>Sample CSV</Button>
          <Button size="small" component="label" startIcon={<FileUploadRounded />} disabled={!backendEnabled || bulkCreate.isPending}>
            Upload CSV<input hidden type="file" accept=".csv,text/csv" onChange={upload} />
          </Button>
        </Stack>
      </Stack>
      {!backendEnabled && <Alert severity="info" sx={{ mt: 1 }}>Bulk database actions are disabled while the grid uses the JSON fallback. Export and selection still work.</Alert>}
      <Snackbar open={notice !== null} autoHideDuration={4500} onClose={() => setNotice(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity={notice?.severity ?? 'success'} variant="filled" onClose={() => setNotice(null)}>{notice?.text}</Alert>
      </Snackbar>
    </Box>
  )
}
