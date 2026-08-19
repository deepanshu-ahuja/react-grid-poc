import { Router } from 'express'
import {
  bulkUpdateSelectionStatusHandler, exportSelectionHandler, getEmployees, getSelection,
} from '../controllers/employee.controller.js'

export const serverGridRouter = Router()

// Dedicated server-grid reads and selection-aware actions. Client-grid fetch-all
// and normal resource CRUD remain in their own route namespaces.
serverGridRouter.post('/employees/query', getEmployees)
serverGridRouter.post('/employees/selection/resolve', getSelection)
serverGridRouter.patch('/employees/selection/status', bulkUpdateSelectionStatusHandler)
serverGridRouter.post('/employees/selection/export', exportSelectionHandler)
