import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import type { EmployeeGridProps } from './shared/clientGridContract'

export type GridType = 'mui' | 'ag'

interface GridAdapter {
  id: GridType
  label: string
  component: LazyExoticComponent<ComponentType<EmployeeGridProps>>
}

/** Demo-only chooser. A real project can copy just one library folder. */
export const gridAdapters: Record<GridType, GridAdapter> = {
  mui: {
    id: 'mui',
    label: 'MUI Data Grid',
    component: lazy(() => import('./mui/MuiClientEmployeeGrid').then(({ MuiClientEmployeeGrid }) => ({ default: MuiClientEmployeeGrid }))),
  },
  ag: {
    id: 'ag',
    label: 'AG Grid',
    component: lazy(() => import('./ag-grid/AgClientEmployeeGrid').then(({ AgClientEmployeeGrid }) => ({ default: AgClientEmployeeGrid }))),
  },
}
