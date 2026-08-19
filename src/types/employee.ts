export type Department = 'Engineering' | 'Design' | 'Product' | 'Sales' | 'Finance'
export type EmployeeStatus = 'Active' | 'On leave' | 'Inactive'

export interface Employee {
  id: number
  name: string
  email: string
  department: Department
  role: string
  location: string
  salary: number
  startDate: string
  status: EmployeeStatus
}
