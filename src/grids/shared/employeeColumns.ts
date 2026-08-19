import type { Employee } from '../../types/employee'

export type EmployeeColumnField = keyof Employee

export interface EmployeeColumnDefinition {
  field: EmployeeColumnField
  headerName: string
  minWidth: number
  flex?: number
  kind?: 'number' | 'date' | 'status'
}

/**
 * Domain column metadata shared by the two libraries. Each library maps this
 * small definition to its own native column type inside its adapter folder.
 */
export const employeeColumns: EmployeeColumnDefinition[] = [
  { field: 'name', headerName: 'Employee', minWidth: 180, flex: 1 },
  { field: 'email', headerName: 'Email', minWidth: 210, flex: 1.2 },
  { field: 'department', headerName: 'Department', minWidth: 140 },
  { field: 'role', headerName: 'Role', minWidth: 180, flex: 1 },
  { field: 'location', headerName: 'Location', minWidth: 130 },
  { field: 'salary', headerName: 'Salary', minWidth: 125, kind: 'number' },
  { field: 'startDate', headerName: 'Start date', minWidth: 130, kind: 'date' },
  { field: 'status', headerName: 'Status', minWidth: 120, kind: 'status' },
]

export const formatSalary = (value: number) => `₹${value.toLocaleString('en-IN')}`
export const formatDate = (value: string) => new Date(value).toLocaleDateString('en-IN')
