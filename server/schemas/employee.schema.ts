import { z } from 'zod'

export const employeeIdSchema = z.object({
  id: z.coerce.number().int().positive(),
})

export const employeeInputSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.email().transform((value) => value.toLowerCase()),
  department: z.enum(['Engineering', 'Design', 'Product', 'Sales', 'Finance']),
  role: z.string().trim().min(2).max(100),
  location: z.string().trim().min(2).max(100),
  salary: z.number().finite().nonnegative().max(100_000_000),
  startDate: z.coerce.date(),
  status: z.enum(['Active', 'On leave', 'Inactive']),
})

export const employeeUpdateSchema = employeeInputSchema.partial().refine(
  (input) => Object.keys(input).length > 0,
  { message: 'At least one field must be supplied' },
)

export const employeeBulkImportSchema = z.object({
  // Keep one request bounded; larger production imports should use a job/queue.
  employees: z.array(employeeInputSchema).min(1).max(1000),
})

export const employeeBulkStatusSchema = z.object({
  ids: z.array(z.number().int().positive()).min(1).max(10000).transform((ids) => [...new Set(ids)]),
  status: z.enum(['Active', 'On leave', 'Inactive']),
})

export type EmployeeInput = z.infer<typeof employeeInputSchema>
export type EmployeeUpdate = z.infer<typeof employeeUpdateSchema>
export type EmployeeBulkStatus = z.infer<typeof employeeBulkStatusSchema>
