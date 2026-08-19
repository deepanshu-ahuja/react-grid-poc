import { useEffect, useState } from 'react'
import {
  Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent,
  DialogTitle, Divider, Stack, Tab, Tabs, TextField, Typography,
} from '@mui/material'
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded'
import type { EmployeeInput } from '../services/employeeCrudApi'
import { useBackendEmployee, useCreateEmployee, useDeleteEmployee, useUpdateEmployee } from '../hooks/useEmployeeCrud'
import { EmployeeForm } from './EmployeeForm'

interface Props { open: boolean; onClose: () => void }

const emptyEmployee: EmployeeInput = {
  name: '', email: '', department: 'Engineering', role: '', location: '', salary: 0,
  startDate: new Date().toISOString().slice(0, 10), status: 'Active',
}

function message(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong'
}

export function EmployeeCrudDialog({ open, onClose }: Props) {
  const [tab, setTab] = useState<'create' | 'manage'>('create')
  const [createForm, setCreateForm] = useState<EmployeeInput>(emptyEmployee)
  const [editForm, setEditForm] = useState<EmployeeInput>(emptyEmployee)
  const [idInput, setIdInput] = useState('')
  const [lookupId, setLookupId] = useState<number | null>(null)
  const [notice, setNotice] = useState('')
  const employeeQuery = useBackendEmployee(lookupId)
  const createMutation = useCreateEmployee()
  const updateMutation = useUpdateEmployee()
  const deleteMutation = useDeleteEmployee()

  useEffect(() => {
    if (!employeeQuery.data) return
    const { id: _id, ...employee } = employeeQuery.data
    void _id
    setEditForm(employee)
  }, [employeeQuery.data])

  const lookup = () => {
    const id = Number(idInput)
    if (Number.isInteger(id) && id > 0) setLookupId(id)
  }

  const create = () => createMutation.mutate(createForm, {
    onSuccess: (employee) => {
      setCreateForm(emptyEmployee)
      setNotice(`Employee created with ID ${employee.id}.`)
    },
  })

  const update = () => {
    if (lookupId === null) return
    updateMutation.mutate({ id: lookupId, input: editForm }, { onSuccess: () => setNotice(`Employee ${lookupId} updated.`) })
  }

  const remove = () => {
    if (lookupId === null) return
    deleteMutation.mutate(lookupId, {
      onSuccess: () => {
        setNotice(`Employee ${lookupId} deleted.`)
        setLookupId(null)
        setIdInput('')
      },
    })
  }

  const activeError = createMutation.error ?? updateMutation.error ?? deleteMutation.error

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>Backend employee API</DialogTitle>
      <DialogContent dividers>
        <Alert severity="info" sx={{ mb: 2 }}>CRUD operations update the same MongoDB employee records shown by both grids in API mode.</Alert>
        {notice && <Alert severity="success" onClose={() => setNotice('')} sx={{ mb: 2 }}>{notice}</Alert>}
        {activeError && <Alert severity="error" sx={{ mb: 2 }}>{message(activeError)}</Alert>}
        <Tabs value={tab} onChange={(_, value: 'create' | 'manage') => setTab(value)}>
          <Tab value="create" label="Create employee" />
          <Tab value="manage" label="Find / update / delete" />
        </Tabs>
        {tab === 'create' && <EmployeeForm value={createForm} onChange={setCreateForm} onSubmit={create} submitLabel="Create employee" loading={createMutation.isPending} />}
        {tab === 'manage' && (
          <Box pt={2}>
            <Stack direction="row" spacing={1}>
              <TextField label="Employee ID" type="number" value={idInput} onChange={(event) => setIdInput(event.target.value)} size="small" slotProps={{ htmlInput: { min: 1 } }} />
              <Button variant="outlined" onClick={lookup} disabled={!idInput}>Find employee</Button>
            </Stack>
            {employeeQuery.isFetching && <Stack direction="row" spacing={1} py={4} alignItems="center"><CircularProgress size={22} /><Typography>Loading employee…</Typography></Stack>}
            {employeeQuery.isError && <Alert severity="warning" sx={{ mt: 2 }}>{message(employeeQuery.error)}</Alert>}
            {employeeQuery.data && !employeeQuery.isFetching && (
              <>
                <EmployeeForm value={editForm} onChange={setEditForm} onSubmit={update} submitLabel="Update employee" loading={updateMutation.isPending} />
                <Divider sx={{ my: 2 }} />
                <Button color="error" startIcon={<DeleteOutlineRounded />} onClick={remove} disabled={deleteMutation.isPending}>Delete employee</Button>
              </>
            )}
          </Box>
        )}
      </DialogContent>
      <DialogActions><Button onClick={onClose}>Close</Button></DialogActions>
    </Dialog>
  )
}
