import { Router } from 'express'
import { listEmployeesHandler } from '../controllers/employee.controller.js'

export const clientGridRouter = Router()

// Fetch-once route: the browser receives every row and owns filtering, sorting,
// pagination, and explicit row selection.
clientGridRouter.get('/employees', listEmployeesHandler)
