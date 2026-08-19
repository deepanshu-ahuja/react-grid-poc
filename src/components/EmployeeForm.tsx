import { Button, MenuItem, Stack, TextField } from '@mui/material'
import type { FormEvent } from 'react'
import type { EmployeeInput } from '../services/employeeCrudApi'

interface Props {
  value: EmployeeInput
  onChange: (value: EmployeeInput) => void
  onSubmit: () => void
  submitLabel: string
  loading: boolean
}

export function EmployeeForm({ value, onChange, onSubmit, submitLabel, loading }: Props) {
  const set = <Key extends keyof EmployeeInput>(field: Key, fieldValue: EmployeeInput[Key]) => onChange({ ...value, [field]: fieldValue })
  const submit = (event: FormEvent) => { event.preventDefault(); onSubmit() }

  return (
    <Stack component="form" onSubmit={submit} spacing={2} pt={2}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <TextField label="Name" value={value.name} onChange={(event) => set('name', event.target.value)} required fullWidth />
        <TextField label="Email" type="email" value={value.email} onChange={(event) => set('email', event.target.value)} required fullWidth />
      </Stack>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <TextField select label="Department" value={value.department} onChange={(event) => set('department', event.target.value as EmployeeInput['department'])} fullWidth>
          {['Engineering', 'Design', 'Product', 'Sales', 'Finance'].map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
        </TextField>
        <TextField label="Role" value={value.role} onChange={(event) => set('role', event.target.value)} required fullWidth />
      </Stack>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <TextField label="Location" value={value.location} onChange={(event) => set('location', event.target.value)} required fullWidth />
        <TextField label="Salary" type="number" value={value.salary} onChange={(event) => set('salary', Number(event.target.value))} required fullWidth slotProps={{ htmlInput: { min: 0 } }} />
      </Stack>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <TextField label="Start date" type="date" value={value.startDate.slice(0, 10)} onChange={(event) => set('startDate', event.target.value)} required fullWidth slotProps={{ inputLabel: { shrink: true } }} />
        <TextField select label="Status" value={value.status} onChange={(event) => set('status', event.target.value as EmployeeInput['status'])} fullWidth>
          {['Active', 'On leave', 'Inactive'].map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
        </TextField>
      </Stack>
      <Button type="submit" variant="contained" size="large" disabled={loading}>{loading ? 'Saving…' : submitLabel}</Button>
    </Stack>
  )
}
