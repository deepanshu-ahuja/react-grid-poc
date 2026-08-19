import { Chip } from '@mui/material'
import type { EmployeeStatus } from '../types/employee'

const colors: Record<EmployeeStatus, 'success' | 'warning' | 'default'> = {
  Active: 'success',
  'On leave': 'warning',
  Inactive: 'default',
}

export function StatusBadge({ status }: { status: EmployeeStatus }) {
  return <Chip label={status} color={colors[status]} size="small" variant="outlined" />
}
