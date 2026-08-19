import { useQuery } from '@tanstack/react-query'
import { emptyServerScope } from '../grids/shared/serverGridContract'
import { queryServerEmployees, serverEmployeeKeys } from '../services/serverGridApi'

const allEmployeesQuery = { page: 0, pageSize: 1, ...emptyServerScope() }

/** Fetch the collection total only when the user chooses the All records scope. */
export function useAllEmployeesCount(enabled: boolean) {
  return useQuery({
    queryKey: serverEmployeeKeys.allCount,
    queryFn: async () => (await queryServerEmployees(allEmployeesQuery)).total,
    enabled,
    staleTime: 60_000,
  })
}
