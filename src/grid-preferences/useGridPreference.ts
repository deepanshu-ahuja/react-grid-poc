import { useCallback, useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { gridPreferenceApi } from './gridPreferenceApi'
import {
  emptyGridPreferenceState,
  type GridPreferenceKey,
  type GridPreferenceResponse,
  type GridPreferenceSaveStatus,
  type GridPreferenceState,
} from './gridPreferenceContract'

const gridPreferenceQueryKey = (gridKey: GridPreferenceKey) => ['grid-preference', gridKey] as const

interface PendingSave {
  gridKey: GridPreferenceKey
  state: GridPreferenceState
}

/** Backend-backed grid state with local optimistic updates and debounced writes. */
export function useGridPreference(gridKey: GridPreferenceKey) {
  const queryClient = useQueryClient()
  const [drafts, setDrafts] = useState<Partial<Record<GridPreferenceKey, GridPreferenceState>>>({})
  const [statusByKey, setStatusByKey] = useState<Partial<Record<GridPreferenceKey, GridPreferenceSaveStatus>>>({})
  const [resetVersionByKey, setResetVersionByKey] = useState<Partial<Record<GridPreferenceKey, number>>>({})
  const draftsRef = useRef(drafts)
  const pendingRef = useRef<PendingSave | null>(null)
  const timerRef = useRef<number | null>(null)

  const query = useQuery({
    queryKey: gridPreferenceQueryKey(gridKey),
    queryFn: () => gridPreferenceApi.get(gridKey),
    staleTime: 5 * 60_000,
    retry: 1,
  })

  const saveMutation = useMutation({
    mutationFn: ({ gridKey: key, state }: PendingSave) => gridPreferenceApi.save(key, state),
    onSuccess: (saved, variables) => {
      queryClient.setQueryData(gridPreferenceQueryKey(variables.gridKey), saved)
      setStatusByKey((current) => ({ ...current, [variables.gridKey]: 'saved' }))
    },
    onError: (_error, variables) => {
      setStatusByKey((current) => ({ ...current, [variables.gridKey]: 'error' }))
    },
  })

  const scheduleSave = useCallback((pending: PendingSave) => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    pendingRef.current = pending
    setStatusByKey((current) => ({ ...current, [pending.gridKey]: 'saving' }))
    timerRef.current = window.setTimeout(() => {
      pendingRef.current = null
      timerRef.current = null
      saveMutation.mutate(pending)
    }, 750)
  }, [saveMutation])

  // Flush a pending write if the user changes library/mode or leaves the page.
  useEffect(() => () => {
    const pending = pendingRef.current
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    if (pending) void gridPreferenceApi.save(pending.gridKey, pending.state)
    timerRef.current = null
    pendingRef.current = null
  }, [gridKey])

  const update = useCallback((patch: Partial<GridPreferenceState>) => {
    const cached = queryClient.getQueryData<GridPreferenceResponse>(gridPreferenceQueryKey(gridKey))
    const current = draftsRef.current[gridKey] ?? cached?.state ?? emptyGridPreferenceState()
    const next = { ...current, ...patch }
    const nextDrafts = { ...draftsRef.current, [gridKey]: next }
    draftsRef.current = nextDrafts
    setDrafts(nextDrafts)
    scheduleSave({ gridKey, state: next })
  }, [gridKey, queryClient, scheduleSave])

  const resetMutation = useMutation({
    mutationFn: gridPreferenceApi.remove,
    onSuccess: (_result, key) => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
      pendingRef.current = null
      timerRef.current = null
      const nextDrafts = { ...draftsRef.current, [key]: emptyGridPreferenceState() }
      draftsRef.current = nextDrafts
      setDrafts(nextDrafts)
      queryClient.setQueryData<GridPreferenceResponse>(gridPreferenceQueryKey(key), {
        gridKey: key,
        schemaVersion: 1,
        state: emptyGridPreferenceState(),
        updatedAt: null,
      })
      setResetVersionByKey((current) => ({ ...current, [key]: (current[key] ?? 0) + 1 }))
      setStatusByKey((current) => ({ ...current, [key]: 'idle' }))
    },
    onError: (_error, key) => {
      setStatusByKey((current) => ({ ...current, [key]: 'error' }))
    },
  })

  return {
    state: drafts[gridKey] ?? query.data?.state ?? emptyGridPreferenceState(),
    isReady: !query.isPending,
    loadError: query.isError,
    status: statusByKey[gridKey] ?? 'idle',
    resetVersion: resetVersionByKey[gridKey] ?? 0,
    update,
    reset: () => resetMutation.mutate(gridKey),
    isResetting: resetMutation.isPending,
  }
}
