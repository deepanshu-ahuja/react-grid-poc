import cors from 'cors'
import express from 'express'
import { env } from './config/env.js'
import { errorHandler } from './middleware/error-handler.js'
import { clientGridRouter } from './routes/client-grid.routes.js'
import { employeeRouter } from './routes/employee.routes.js'
import { gridPreferenceRouter } from './routes/grid-preference.routes.js'
import { serverGridRouter } from './routes/server-grid.routes.js'

export const app = express()

app.use(cors({ origin: env.clientOrigins }))
app.use(express.json({ limit: '1mb' }))

app.get('/api/health', (_request, response) => response.json({ status: 'ok' }))
// Route groups are separated by behavior so fetch-all POCs cannot accidentally
// become the API used by future server-paginated grids.
app.use('/api/client-grids', clientGridRouter)
app.use('/api/server-grids', serverGridRouter)
// Resource CRUD and bulk mutations are independent from grid read strategies.
app.use('/api/employees', employeeRouter)
// User-specific UI state is independent from employee data and grid queries.
app.use('/api/grid-preferences', gridPreferenceRouter)
app.use(errorHandler)
