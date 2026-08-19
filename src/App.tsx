import { useState } from 'react'
import { Box, Button, Chip, Container, Paper, Stack, Tab, Tabs, Typography } from '@mui/material'
import GridViewRounded from '@mui/icons-material/GridViewRounded'
import StorageRounded from '@mui/icons-material/StorageRounded'
import { EmployeeCrudDialog } from './components/EmployeeCrudDialog'
import { ClientGridPage } from './pages/ClientGridPage'
import { ServerGridPage } from './pages/ServerGridPage'
import { gridDataSource } from './services/employeeApi'

type GridLibrary = 'mui' | 'ag'
type GridMode = 'client' | 'server'

export default function App() {
  const [library, setLibrary] = useState<GridLibrary>('mui')
  const [mode, setMode] = useState<GridMode>('client')
  const [crudOpen, setCrudOpen] = useState(false)

  return (
    <Box className="app-shell">
      <Container maxWidth={false} sx={{ maxWidth: 1600, py: { xs: 3, md: 5 } }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ xs: 'flex-start', sm: 'center' }} mb={3}>
          <Box className="brand-icon"><GridViewRounded /></Box>
          <Box flex={1}>
            <Stack direction="row" spacing={1} alignItems="center"><Typography variant="h4" fontWeight={800}>Employee grid lab</Typography><Chip size="small" color={mode === 'server' || gridDataSource === 'api' ? 'success' : 'default'} label={mode === 'server' ? 'MongoDB server queries' : gridDataSource === 'api' ? 'MongoDB fetch once' : 'Local JSON'} /></Stack>
            <Typography color="text.secondary">Choose one grid library, then compare its client-side and server-side implementations.</Typography>
          </Box>
          <Button variant="contained" startIcon={<StorageRounded />} onClick={() => setCrudOpen(true)}>Backend CRUD</Button>
        </Stack>
        <Paper elevation={0} sx={{ mb: 2, border: '1px solid', borderColor: 'divider' }}>
          <Tabs value={library} onChange={(_, value: GridLibrary) => setLibrary(value)}>
            <Tab value="mui" label="MUI Data Grid" />
            <Tab value="ag" label="AG Grid" />
          </Tabs>
          <Box borderTop="1px solid" borderColor="divider" px={1}>
            <Tabs value={mode} onChange={(_, value: GridMode) => setMode(value)}>
              <Tab value="client" label="Client-side" />
              <Tab value="server" label="Server-side" />
            </Tabs>
          </Box>
        </Paper>
        {mode === 'client' ? <ClientGridPage grid={library} /> : <ServerGridPage grid={library} />}
        <EmployeeCrudDialog open={crudOpen} onClose={() => setCrudOpen(false)} />
      </Container>
    </Box>
  )
}
