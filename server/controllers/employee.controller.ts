import type { RequestHandler } from 'express'
import {
  employeeBulkImportSchema, employeeBulkStatusSchema, employeeIdSchema,
  employeeInputSchema, employeeUpdateSchema,
} from '../schemas/employee.schema.js'
import {
  gridQuerySchema, selectionBulkStatusSchema, selectionExportSchema, selectionQuerySchema,
} from '../schemas/grid-query.schema.js'
import {
  bulkUpdateSelectionStatus, exportSelection, queryEmployees, resolveSelection,
} from '../services/employee-query.service.js'
import { createEmployeeCsv } from '../utils/employee-csv.js'
import {
  bulkCreateEmployees, bulkUpdateEmployeeStatus, createEmployee, deleteEmployee,
  findEmployee, listAllEmployees, replaceEmployee, updateEmployee,
} from '../services/employee.service.js'

export const getEmployees: RequestHandler = async (request, response) => {
  const query = gridQuerySchema.parse(request.body)
  response.json(await queryEmployees(query))
}

export const getSelection: RequestHandler = async (request, response) => {
  const selection = selectionQuerySchema.parse(request.body)
  response.json(await resolveSelection(selection))
}

export const bulkUpdateSelectionStatusHandler: RequestHandler = async (request, response) => {
  const action = selectionBulkStatusSchema.parse(request.body)
  response.json(await bulkUpdateSelectionStatus(action))
}

export const exportSelectionHandler: RequestHandler = async (request, response) => {
  const selection = selectionExportSchema.parse(request.body)
  const rows = await exportSelection(selection)
  response.setHeader('Content-Type', 'text/csv; charset=utf-8')
  response.setHeader('Content-Disposition', 'attachment; filename="employees-selected.csv"')
  response.send(createEmployeeCsv(rows))
}

export const listEmployeesHandler: RequestHandler = async (_request, response) => {
  const rows = await listAllEmployees()
  response.json({ rows, total: rows.length })
}

export const createEmployeeHandler: RequestHandler = async (request, response) => {
  const input = employeeInputSchema.parse(request.body)
  response.status(201).json(await createEmployee(input))
}

export const bulkCreateEmployeesHandler: RequestHandler = async (request, response) => {
  const { employees } = employeeBulkImportSchema.parse(request.body)
  const rows = await bulkCreateEmployees(employees)
  response.status(201).json({ rows, created: rows.length })
}

export const bulkUpdateEmployeeStatusHandler: RequestHandler = async (request, response) => {
  const input = employeeBulkStatusSchema.parse(request.body)
  response.json(await bulkUpdateEmployeeStatus(input))
}

export const findEmployeeHandler: RequestHandler = async (request, response) => {
  const { id } = employeeIdSchema.parse(request.params)
  const employee = await findEmployee(id)
  if (!employee) {
    response.status(404).json({ error: 'Employee not found' })
    return
  }
  response.json(employee)
}

export const replaceEmployeeHandler: RequestHandler = async (request, response) => {
  const { id } = employeeIdSchema.parse(request.params)
  const input = employeeInputSchema.parse(request.body)
  const employee = await replaceEmployee(id, input)
  if (!employee) {
    response.status(404).json({ error: 'Employee not found' })
    return
  }
  response.json(employee)
}

export const updateEmployeeHandler: RequestHandler = async (request, response) => {
  const { id } = employeeIdSchema.parse(request.params)
  const input = employeeUpdateSchema.parse(request.body)
  const employee = await updateEmployee(id, input)
  if (!employee) {
    response.status(404).json({ error: 'Employee not found' })
    return
  }
  response.json(employee)
}

export const deleteEmployeeHandler: RequestHandler = async (request, response) => {
  const { id } = employeeIdSchema.parse(request.params)
  const employee = await deleteEmployee(id)
  if (!employee) {
    response.status(404).json({ error: 'Employee not found' })
    return
  }
  response.status(204).send()
}
