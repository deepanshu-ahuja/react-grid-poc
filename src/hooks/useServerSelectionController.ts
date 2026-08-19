import { useCallback, useMemo, useState } from 'react'
import {
  emptyServerScope,
  emptyServerSelection,
  isServerRowSelected,
  type ServerGridScope,
  type ServerSelection,
  type ServerSelectionScope,
} from '../grids/shared/serverGridContract'

interface ServerSelectionControllerOptions {
  scope: ServerSelectionScope
  onScopeChange: (scope: ServerSelectionScope) => void
  pageIds: number[]
  filteredTotal: number
  allTotal: number
  filteredQuery: ServerGridScope
}

/**
 * Shared selection rules for MUI and AG Grid server adapters.
 * This hook performs no HTTP calls; it only records the user's selection intent.
 */
export function useServerSelectionController({
  scope,
  onScopeChange,
  pageIds,
  filteredTotal,
  allTotal,
  filteredQuery,
}: ServerSelectionControllerOptions) {
  const [selection, setSelection] = useState<ServerSelection>(emptyServerSelection)

  const scopeTotal = scope === 'page' ? pageIds.length : scope === 'filtered' ? filteredTotal : allTotal
  const selectedCount = selection.mode === 'include'
    ? selection.ids.size
    : Math.max(0, scopeTotal - selection.ids.size)

  const headerState = useMemo(() => {
    if (scope === 'page') {
      const selectedOnPage = pageIds.filter((id) => isServerRowSelected(selection, id)).length
      return {
        checked: pageIds.length > 0 && selectedOnPage === pageIds.length,
        indeterminate: selectedOnPage > 0 && selectedOnPage < pageIds.length,
        disabled: pageIds.length === 0,
      }
    }

    const checked = scopeTotal > 0 && selection.mode === 'exclude' && selection.ids.size === 0
    return {
      checked,
      indeterminate: selectedCount > 0 && !checked,
      disabled: scopeTotal === 0,
    }
  }, [pageIds, scope, scopeTotal, selectedCount, selection])

  const changeScope = useCallback((nextScope: ServerSelectionScope) => {
    onScopeChange(nextScope)
    // A scope switch changes what "all" means, so retaining the old selection
    // would be ambiguous and potentially dangerous for a later bulk action.
    setSelection(emptyServerSelection())
  }, [onScopeChange])

  const toggleHeader = useCallback((checked: boolean) => {
    if (scope === 'page') {
      setSelection((current) => {
        const ids = current.mode === 'include' ? new Set(current.ids) : new Set<number>()
        for (const id of pageIds) {
          if (checked) ids.add(id)
          else ids.delete(id)
        }
        return { mode: 'include', ids }
      })
      return
    }

    // Filtered/all selection uses an exclusion model because most matching
    // rows are not loaded. An empty exclusion set means every scoped row.
    setSelection(checked ? { mode: 'exclude', ids: new Set() } : emptyServerSelection())
  }, [pageIds, scope])

  const clearSelection = useCallback(() => setSelection(emptyServerSelection()), [])
  const selectionQuery = scope === 'all' ? emptyServerScope() : filteredQuery

  return {
    scope,
    selection,
    selectionQuery,
    selectedCount,
    scopeTotal,
    headerState,
    setSelection,
    changeScope,
    toggleHeader,
    clearSelection,
  }
}
