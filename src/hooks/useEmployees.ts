import { useQuery } from '@tanstack/react-query'
import { getEmployees, gridDataSource } from '../services/employeeApi'

// Include the source in the cache key so switching API/JSON never returns stale
// rows from the other source.
export const employeeKeys = { all: ['employees', gridDataSource] as const }

/** Fetch-once query shared by both client-side grid libraries. */
export function useEmployees() {
  return useQuery({
    queryKey: employeeKeys.all,
    queryFn: getEmployees,
    staleTime: 5 * 60 * 1000,
  })
}
