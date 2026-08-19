import { useState, type ChangeEvent } from 'react'
import DownloadRounded from '@mui/icons-material/DownloadRounded'
import FileUploadRounded from '@mui/icons-material/FileUploadRounded'
import PlaylistAddCheckRounded from '@mui/icons-material/PlaylistAddCheckRounded'
import {
  Alert, Box, Button, MenuItem, Select, Snackbar, Stack, Typography,
} from '@mui/material'
import { useBulkCreateEmployees, useServerBulkUpdateEmployeeStatus } from '../hooks/useEmployeeCrud'
import type { ServerGridScope, ServerSelection } from '../grids/shared/serverGridContract'
import { downloadServerSelectionCsv } from '../services/serverGridApi'
import type { Employee, EmployeeStatus } from '../types/employee'
import { exportEmployeesCsv, parseEmployeeCsv } from '../utils/employeeCsv'

interface ServerGridActionsProps {
  rows: Employee[]
  selectedCount: number
  selection: ServerSelection
  selectionQuery: ServerGridScope
  onClearSelection: () => void
  onDataChanged: () => void
}

/** Real backend actions shared by the MUI and AG server-grid adapters. */
export function ServerGridActions({
  rows,
  selectedCount,
  selection,
  selectionQuery,
  onClearSelection,
  onDataChanged,
}: ServerGridActionsProps) {
  const [status, setStatus] = useState<EmployeeStatus>('Active')
  const [exporting, setExporting] = useState(false)
  const [notice, setNotice] = useState<{ text: string; severity: 'success' | 'error' } | null>(null)
  const bulkStatus = useServerBulkUpdateEmployeeStatus()
  const bulkCreate = useBulkCreateEmployees()

  const applyStatus = () => bulkStatus.mutate({ selection, query: selectionQuery, status }, {
    onSuccess: ({ matched, modified }) => {
      setNotice({
        severity: 'success',
        text: matched === 0
          ? 'No employees matched the submitted selection.'
          : modified
            ? `Changed ${modified} of ${matched} matched employee${matched === 1 ? '' : 's'} to ${status}.`
            : `No changes needed; all ${matched} matched employee${matched === 1 ? ' already has' : 's already have'} status ${status}.`,
      })
      onClearSelection()
      onDataChanged()
    },
    onError: (error) => setNotice({ severity: 'error', text: error instanceof Error ? error.message : 'Status update failed' }),
  })

  const exportSelected = async () => {
    setExporting(true)
    try {
      await downloadServerSelectionCsv(selection, selectionQuery)
      setNotice({ severity: 'success', text: `Exported ${selectedCount} selected employee${selectedCount === 1 ? '' : 's'}.` })
    } catch (error) {
      setNotice({ severity: 'error', text: error instanceof Error ? error.message : 'Selected export failed' })
    } finally {
      setExporting(false)
    }
  }

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const employees = parseEmployeeCsv(await file.text())
      bulkCreate.mutate(employees, {
        onSuccess: ({ created }) => {
          setNotice({ severity: 'success', text: `Imported ${created} employee${created === 1 ? '' : 's'}.` })
          onDataChanged()
        },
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
          <PlaylistAddCheckRounded color={selectedCount ? 'primary' : 'disabled'} />
          <Typography fontWeight={700}>Selected action</Typography>
          <Select size="small" value={status} onChange={(event) => setStatus(event.target.value as EmployeeStatus)} disabled={!selectedCount}>
            {['Active', 'On leave', 'Inactive'].map((value) => <MenuItem key={value} value={value}>{value}</MenuItem>)}
          </Select>
          <Button variant="contained" size="small" onClick={applyStatus} disabled={!selectedCount || bulkStatus.isPending}>
            Apply status
          </Button>
        </Stack>
        <Box flex={1} />
        <Stack direction="row" gap={1} flexWrap="wrap">
          <Button size="small" startIcon={<DownloadRounded />} onClick={() => exportEmployeesCsv(rows, 'employees-page.csv')} disabled={!rows.length}>
            Export page
          </Button>
          <Button size="small" startIcon={<DownloadRounded />} onClick={exportSelected} disabled={!selectedCount || exporting}>
            Export selected
          </Button>
          <Button size="small" component="a" href="/employee-import-template.csv" download startIcon={<DownloadRounded />}>
            CSV template
          </Button>
          <Button size="small" component="a" href="/employee-import-sample.csv" download startIcon={<DownloadRounded />}>
            Sample CSV
          </Button>
          <Button size="small" component="label" startIcon={<FileUploadRounded />} disabled={bulkCreate.isPending}>
            Upload CSV<input hidden type="file" accept=".csv,text/csv" onChange={upload} />
          </Button>
        </Stack>
      </Stack>
      <Snackbar open={notice !== null} autoHideDuration={4500} onClose={() => setNotice(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity={notice?.severity ?? 'success'} variant="filled" onClose={() => setNotice(null)}>{notice?.text}</Alert>
      </Snackbar>
    </Box>
  )
}
