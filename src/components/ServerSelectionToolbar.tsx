import { Button, Chip, FormControl, InputLabel, MenuItem, Select, Stack, Typography } from '@mui/material'
import DeselectRounded from '@mui/icons-material/DeselectRounded'
import { selectionScopeLabels } from '../grids/shared/selectionScope'
import type { ServerSelectionScope } from '../grids/shared/serverGridContract'

interface ServerSelectionToolbarProps {
  scope: ServerSelectionScope
  selectedCount: number
  scopeTotal: number
  allCountLoading: boolean
  onScopeChange: (scope: ServerSelectionScope) => void
  onClear: () => void
}

/** Scope dropdown controls what the checkbox in the grid header means. */
export function ServerSelectionToolbar({
  scope,
  selectedCount,
  scopeTotal,
  allCountLoading,
  onScopeChange,
  onClear,
}: ServerSelectionToolbarProps) {
  const description = scope === 'page'
    ? `Header checkbox applies to ${scopeTotal} loaded rows on this page.`
    : scope === 'filtered'
      ? `Header checkbox applies to all ${scopeTotal} rows matching the backend filters.`
      : allCountLoading
        ? 'Loading the total number of database records…'
        : `Header checkbox applies to all ${scopeTotal} database records, ignoring filters.`

  return (
    <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ xs: 'flex-start', md: 'center' }} px={2} py={1.5} borderBottom="1px solid" borderColor="divider">
      <FormControl size="small" sx={{ minWidth: 175 }}>
        <InputLabel id="selection-scope-label">Header selection</InputLabel>
        <Select
          labelId="selection-scope-label"
          label="Header selection"
          value={scope}
          onChange={(event) => onScopeChange(event.target.value as ServerSelectionScope)}
        >
          {Object.entries(selectionScopeLabels).map(([value, label]) => (
            <MenuItem key={value} value={value}>{label}</MenuItem>
          ))}
        </Select>
      </FormControl>
      <Chip size="small" color={selectedCount ? 'primary' : 'default'} label={`${selectedCount} selected`} />
      <Button size="small" startIcon={<DeselectRounded />} disabled={selectedCount === 0} onClick={onClear}>
        Clear selection
      </Button>
      <Typography variant="caption" color="text.secondary">{description}</Typography>
    </Stack>
  )
}
