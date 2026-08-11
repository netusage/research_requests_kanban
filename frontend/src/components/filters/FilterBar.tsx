import { useState } from 'react'
import AddIcon from '@mui/icons-material/Add'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import type { Priority, RequestStatus } from '../../api/types'
import { useBoardFiltersStore } from '../../store/boardFiltersStore'
import { CreateRequestDialog } from '../request/CreateRequestDialog'

const ALL = '__all__'
const STATUSES: RequestStatus[] = ['New', 'InProgress', 'Done']
const PRIORITIES: Priority[] = ['Low', 'Medium', 'High']

export function FilterBar() {
  const { status, priority, sortDir, setStatus, setPriority, setSortDir } = useBoardFiltersStore()
  const [createOpen, setCreateOpen] = useState(false)

  return (
    <Box className="flex items-center justify-between gap-3 p-4 pb-0">
      <Typography variant="h5">Research Requests</Typography>

      <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
        <TextField
          select
          label="Status"
          size="small"
          value={status ?? ALL}
          onChange={(e) => setStatus(e.target.value === ALL ? null : (e.target.value as RequestStatus))}
          className="w-36"
        >
          <MenuItem value={ALL}>All statuses</MenuItem>
          {STATUSES.map((s) => (
            <MenuItem key={s} value={s}>
              {s}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          select
          label="Priority"
          size="small"
          value={priority ?? ALL}
          onChange={(e) => setPriority(e.target.value === ALL ? null : (e.target.value as Priority))}
          className="w-36"
        >
          <MenuItem value={ALL}>All priorities</MenuItem>
          {PRIORITIES.map((p) => (
            <MenuItem key={p} value={p}>
              {p}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          select
          label="Sort"
          size="small"
          value={sortDir}
          onChange={(e) => setSortDir(e.target.value as 'asc' | 'desc')}
          className="w-40"
        >
          <MenuItem value="desc">Newest first</MenuItem>
          <MenuItem value="asc">Oldest first</MenuItem>
        </TextField>

        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreateOpen(true)}>
          New request
        </Button>
      </Stack>

      <CreateRequestDialog open={createOpen} onClose={() => setCreateOpen(false)} />
    </Box>
  )
}
