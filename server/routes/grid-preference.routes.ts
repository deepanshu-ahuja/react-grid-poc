import { Router } from 'express'
import {
  deleteGridPreferenceHandler,
  getGridPreferenceHandler,
  saveGridPreferenceHandler,
} from '../controllers/grid-preference.controller.js'

export const gridPreferenceRouter = Router()

gridPreferenceRouter.get('/:gridKey', getGridPreferenceHandler)
gridPreferenceRouter.put('/:gridKey', saveGridPreferenceHandler)
gridPreferenceRouter.delete('/:gridKey', deleteGridPreferenceHandler)
