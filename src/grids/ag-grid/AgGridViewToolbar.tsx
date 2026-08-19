import { useState } from 'react'
import FilterAltOffRounded from '@mui/icons-material/FilterAltOffRounded'
import RestartAltRounded from '@mui/icons-material/RestartAltRounded'
import ViewColumnRounded from '@mui/icons-material/ViewColumnRounded'
import {
  Box,
  Button,
  Checkbox,
  Divider,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
} from '@mui/material'
import type { GridApi } from 'ag-grid-community'
import type { Employee } from '../../types/employee'
import { employeeColumns } from '../shared/employeeColumns'

interface AgGridViewToolbarProps {
  api: GridApi<Employee> | null
}

/** Visible Community-compatible controls for AG column and filter state. */
export function AgGridViewToolbar({ api }: AgGridViewToolbarProps) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const [visibilityVersion, setVisibilityVersion] = useState(0)
  void visibilityVersion

  const setColumnVisible = (field: string, visible: boolean) => {
    api?.setColumnsVisible([field], visible)
    setVisibilityVersion((current) => current + 1)
  }

  const showAllColumns = () => {
    api?.setColumnsVisible(employeeColumns.map(({ field }) => field), true)
    setVisibilityVersion((current) => current + 1)
  }

  const resetColumns = () => {
    api?.resetColumnState()
    setVisibilityVersion((current) => current + 1)
  }

  return (
    <Box px={2} py={1} borderBottom="1px solid" borderColor="divider">
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
        <Button
          size="small"
          startIcon={<ViewColumnRounded />}
          disabled={!api}
          onClick={(event) => setAnchor(event.currentTarget)}
        >
          Columns
        </Button>
        <Button size="small" startIcon={<RestartAltRounded />} disabled={!api} onClick={resetColumns}>
          Reset columns
        </Button>
        <Button size="small" startIcon={<FilterAltOffRounded />} disabled={!api} onClick={() => api?.setFilterModel(null)}>
          Clear filters
        </Button>
      </Stack>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        {employeeColumns.map((column) => {
          const visible = api?.getColumn(column.field)?.isVisible() ?? true
          return (
            <MenuItem
              key={column.field}
              dense
              onClick={() => setColumnVisible(column.field, !visible)}
            >
              <Checkbox size="small" checked={visible} />
              <ListItemText>{column.headerName}</ListItemText>
            </MenuItem>
          )
        })}
        <Divider />
        <MenuItem dense onClick={showAllColumns}>Show all columns</MenuItem>
      </Menu>
    </Box>
  )
}
