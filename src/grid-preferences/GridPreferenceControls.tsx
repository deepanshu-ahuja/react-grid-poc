import RestartAltRounded from '@mui/icons-material/RestartAltRounded'
import { Button, Chip, Stack, Tooltip } from '@mui/material'
import type { GridPreferenceSaveStatus } from './gridPreferenceContract'

interface GridPreferenceControlsProps {
  status: GridPreferenceSaveStatus
  loadError: boolean
  isResetting: boolean
  onReset: () => void
}

const statusLabels: Record<GridPreferenceSaveStatus, string> = {
  idle: 'Default view',
  saving: 'Saving view…',
  saved: 'View saved',
  error: 'View not saved',
}

export function GridPreferenceControls({
  status,
  loadError,
  isResetting,
  onReset,
}: GridPreferenceControlsProps) {
  const effectiveStatus = loadError ? 'error' : status
  return (
    <Stack direction="row" spacing={1} alignItems="center">
      <Chip
        size="small"
        color={effectiveStatus === 'error' ? 'error' : effectiveStatus === 'saved' ? 'success' : 'default'}
        label={statusLabels[effectiveStatus]}
      />
      <Tooltip title="Remove your saved filters, sorting, pagination and column layout">
        <span>
          <Button
            size="small"
            startIcon={<RestartAltRounded />}
            onClick={onReset}
            disabled={isResetting || status === 'saving'}
          >
            Reset view
          </Button>
        </span>
      </Tooltip>
    </Stack>
  )
}
