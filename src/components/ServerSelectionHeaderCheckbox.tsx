import { Checkbox, Tooltip } from '@mui/material'

interface ServerSelectionHeaderCheckboxProps {
  checked: boolean
  indeterminate: boolean
  disabled: boolean
  label: string
  onChange: (checked: boolean) => void
}

/** Shared visual checkbox; each adapter decides how to place it in its header. */
export function ServerSelectionHeaderCheckbox({
  checked,
  indeterminate,
  disabled,
  label,
  onChange,
}: ServerSelectionHeaderCheckboxProps) {
  return (
    <Tooltip title={label}>
      <span>
        <Checkbox
          size="small"
          checked={checked}
          indeterminate={indeterminate}
          disabled={disabled}
          inputProps={{ 'aria-label': label }}
          // AG's header controller handles native change events itself. A
          // stopped click works consistently in both AG and MUI custom headers.
          onClick={(event) => {
            event.stopPropagation()
            onChange(!checked)
          }}
        />
      </span>
    </Tooltip>
  )
}
