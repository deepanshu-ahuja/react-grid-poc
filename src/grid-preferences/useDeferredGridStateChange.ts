import { useCallback, useEffect, useRef } from 'react'

/**
 * Some grid libraries emit state events while finishing their own render.
 * Notify the parent on the next task so React never receives a cross-component
 * state update during the grid's render phase.
 */
export function useDeferredGridStateChange(
  onChange: (state: Record<string, unknown>) => void,
) {
  const onChangeRef = useRef(onChange)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
  }, [])

  return useCallback((state: Record<string, unknown>) => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null
      onChangeRef.current(state)
    }, 0)
  }, [])
}
