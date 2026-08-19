import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import type { ServerEmployeeGridProps } from './shared/serverGridContract'

export type ServerGridType = 'mui' | 'ag'

interface ServerGridAdapter {
  id: ServerGridType
  label: string
  component: LazyExoticComponent<ComponentType<ServerEmployeeGridProps>>
}

/** Demo-only chooser; client and server implementations stay together by library. */
export const serverGridAdapters: Record<ServerGridType, ServerGridAdapter> = {
  mui: {
    id: 'mui',
    label: 'MUI server grid',
    component: lazy(() => import('./mui/MuiServerEmployeeGrid').then(({ MuiServerEmployeeGrid }) => ({ default: MuiServerEmployeeGrid }))),
  },
  ag: {
    id: 'ag',
    label: 'AG infinite grid',
    component: lazy(() => import('./ag-grid/AgServerEmployeeGrid').then(({ AgServerEmployeeGrid }) => ({ default: AgServerEmployeeGrid }))),
  },
}
