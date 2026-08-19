import SearchRounded from '@mui/icons-material/SearchRounded'
import { InputAdornment, TextField } from '@mui/material'

interface Props { value: string; onChange: (value: string) => void }

export function GridToolbar({ value, onChange }: Props) {
  return (
    <TextField
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder="Search all columns…"
      size="small"
      fullWidth
      slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRounded /></InputAdornment> } }}
      sx={{ maxWidth: 380 }}
    />
  )
}
