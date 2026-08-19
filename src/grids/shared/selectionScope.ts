import type { ServerSelectionScope } from './serverGridContract'

export const selectionScopeLabels: Record<ServerSelectionScope, string> = {
  page: 'Current page',
  filtered: 'Filtered results',
  all: 'All records',
}

export function selectionHeaderLabel(scope: ServerSelectionScope) {
  return `Select or clear ${selectionScopeLabels[scope].toLowerCase()}`
}
