import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { employeeCrudApi, type EmployeeInput } from '../services/employeeCrudApi'
import { bulkUpdateServerSelectionStatus, serverEmployeeKeys } from '../services/serverGridApi'
import type { ServerGridScope, ServerSelection } from '../grids/shared/serverGridContract'
import type { EmployeeStatus } from '../types/employee'

export const backendEmployeeKeys = {
  all: ['backend-employees'] as const,
  detail: (id: number) => ['backend-employees', id] as const,
}

// The main grid uses a different key because it stores the complete fetch-once
// result, while backendEmployeeKeys stores individual CRUD lookup records.
const apiGridKey = ['employees', 'api'] as const

function refreshEmployeeLists(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: backendEmployeeKeys.all })
  void queryClient.invalidateQueries({ queryKey: apiGridKey })
  void queryClient.invalidateQueries({ queryKey: serverEmployeeKeys.root })
}

export function useBackendEmployee(id: number | null) {
  return useQuery({
    queryKey: backendEmployeeKeys.detail(id ?? 0),
    queryFn: () => employeeCrudApi.find(id!),
    enabled: id !== null,
    retry: false,
  })
}

export function useCreateEmployee() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: employeeCrudApi.create,
    onSuccess: (employee) => {
      queryClient.setQueryData(backendEmployeeKeys.detail(employee.id), employee)
      refreshEmployeeLists(queryClient)
    },
  })
}

export function useUpdateEmployee() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: Partial<EmployeeInput> }) => employeeCrudApi.update(id, input),
    onSuccess: (employee) => {
      queryClient.setQueryData(backendEmployeeKeys.detail(employee.id), employee)
      refreshEmployeeLists(queryClient)
    },
  })
}

export function useDeleteEmployee() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: employeeCrudApi.remove,
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: backendEmployeeKeys.detail(id) })
      refreshEmployeeLists(queryClient)
    },
  })
}

export function useBulkCreateEmployees() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: employeeCrudApi.bulkCreate,
    onSuccess: () => refreshEmployeeLists(queryClient),
  })
}

export function useBulkUpdateEmployeeStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ ids, status }: { ids: number[]; status: EmployeeStatus }) => employeeCrudApi.bulkUpdateStatus(ids, status),
    onSuccess: () => refreshEmployeeLists(queryClient),
  })
}

export function useServerBulkUpdateEmployeeStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      selection,
      query,
      status,
    }: {
      selection: ServerSelection
      query: ServerGridScope
      status: EmployeeStatus
    }) => bulkUpdateServerSelectionStatus(selection, query, status),
    onSuccess: () => refreshEmployeeLists(queryClient),
  })
}
