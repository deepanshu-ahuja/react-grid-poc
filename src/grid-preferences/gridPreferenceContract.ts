export const gridPreferenceKeys = [
  'employees-mui-client',
  'employees-mui-server',
  'employees-ag-client',
  'employees-ag-server',
] as const

export type GridPreferenceKey = typeof gridPreferenceKeys[number]

export interface GridPreferenceState {
  search: string
  gridState: Record<string, unknown>
}

export interface GridPreferenceResponse {
  gridKey: GridPreferenceKey
  schemaVersion: 1
  state: GridPreferenceState
  updatedAt: string | null
}

export interface GridPreferenceAdapterProps {
  initialGridState: Record<string, unknown>
  onGridStateChange: (state: Record<string, unknown>) => void
}

export type GridPreferenceSaveStatus = 'idle' | 'saving' | 'saved' | 'error'

export const emptyGridPreferenceState = (): GridPreferenceState => ({
  search: '',
  gridState: {},
})
