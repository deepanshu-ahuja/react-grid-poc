import type { Employee } from '../../types/employee'
import type { GridPreferenceAdapterProps } from '../../grid-preferences/gridPreferenceContract'

/**
 * Library-neutral input accepted by either fetch-once/client-side grid.
 * MUI and AG Grid types must not escape their own adapter folders.
 */
export interface EmployeeGridProps extends GridPreferenceAdapterProps {
  rows: Employee[]
  search: string
  selectedIds: Set<number>
  onSelectionChange: (ids: Set<number>) => void
}
