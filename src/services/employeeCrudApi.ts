import type { Department, Employee, EmployeeStatus } from '../types/employee'
import { apiRequest } from './httpClient'

export interface EmployeeInput {
  name: string
  email: string
  department: Department
  role: string
  location: string
  salary: number
  startDate: string
  status: EmployeeStatus
}

export const employeeCrudApi = {
  find: (id: number) => apiRequest<Employee>(`/api/employees/${id}`),
  create: (input: EmployeeInput) => apiRequest<Employee>('/api/employees', {
    method: 'POST',
    body: JSON.stringify(input),
  }),
  update: (id: number, input: Partial<EmployeeInput>) => apiRequest<Employee>(`/api/employees/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  }),
  remove: (id: number) => apiRequest<void>(`/api/employees/${id}`, { method: 'DELETE' }),
  bulkCreate: (employees: EmployeeInput[]) => apiRequest<{ rows: Employee[]; created: number }>('/api/employees/bulk', {
    method: 'POST',
    body: JSON.stringify({ employees }),
  }),
  bulkUpdateStatus: (ids: number[], status: EmployeeStatus) => apiRequest<{ requested: number; matched: number; modified: number; status: EmployeeStatus }>('/api/employees/bulk/status', {
    method: 'PATCH',
    body: JSON.stringify({ ids, status }),
  }),
}
