import { Router } from 'express'
import {
  bulkCreateEmployeesHandler, bulkUpdateEmployeeStatusHandler,
  createEmployeeHandler, deleteEmployeeHandler, findEmployeeHandler,
  replaceEmployeeHandler, updateEmployeeHandler,
} from '../controllers/employee.controller.js'

export const employeeRouter = Router()

// Declare named bulk routes before /:id so Express never interprets "bulk" as
// an employee identifier.
employeeRouter.post('/bulk', bulkCreateEmployeesHandler)
employeeRouter.patch('/bulk/status', bulkUpdateEmployeeStatusHandler)
employeeRouter.post('/', createEmployeeHandler)
employeeRouter.get('/:id', findEmployeeHandler)
employeeRouter.put('/:id', replaceEmployeeHandler)
employeeRouter.patch('/:id', updateEmployeeHandler)
employeeRouter.delete('/:id', deleteEmployeeHandler)
