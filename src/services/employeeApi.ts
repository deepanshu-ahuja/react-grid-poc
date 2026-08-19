import employees from '../data/employees.json'
import type { Employee } from '../types/employee'
import { apiRequest } from './httpClient'

const delay = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms))

/**
 * Data source switch for the fetch-once client grids.
 * API is the normal POC path; JSON is intentionally retained for offline demos
 * and regression comparisons. Both paths return the same Employee[] contract.
 */
export const gridDataSource = import.meta.env.VITE_GRID_DATA_SOURCE === 'json' ? 'json' : 'api'

export async function getEmployeesFromJson(): Promise<Employee[]> {
  await delay(450)
  return employees as Employee[]
}

export async function getEmployeesFromApi(): Promise<Employee[]> {
  const response = await apiRequest<{ rows: Employee[]; total: number }>('/api/client-grids/employees')
  return response.rows
}

// TanStack Query calls only this function, so changing the source does not
// require changes in either grid component.
export function getEmployees(): Promise<Employee[]> {
  return gridDataSource === 'json' ? getEmployeesFromJson() : getEmployeesFromApi()
}
