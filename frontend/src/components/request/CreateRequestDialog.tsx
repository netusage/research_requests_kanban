import { useState } from 'react'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import type { Priority } from '../../api/types'
import { useCreateRequest } from '../../queries/mutations'

const PRIORITIES: Priority[] = ['Low', 'Medium', 'High']

interface CreateRequestDialogProps {
  open: boolean
  onClose: () => void
}

export function CreateRequestDialog({ open, onClose }: CreateRequestDialogProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<Priority>('Medium')
  const [requesterName, setRequesterName] = useState('')
  const [titleError, setTitleError] = useState<string | null>(null)
  const [requesterNameError, setRequesterNameError] = useState<string | null>(null)

  const createRequest = useCreateRequest()

  function resetForm() {
    setTitle('')
    setDescription('')
    setPriority('Medium')
    setRequesterName('')
    setTitleError(null)
    setRequesterNameError(null)
  }

  function handleClose() {
    resetForm()
    onClose()
  }

  function handleSubmit() {
    const trimmedTitle = title.trim()
    const trimmedRequesterName = requesterName.trim()

    setTitleError(trimmedTitle ? null : 'Title is required.')
    setRequesterNameError(trimmedRequesterName ? null : 'Your name is required.')
    if (!trimmedTitle || !trimmedRequesterName) return

    createRequest.mutate(
      {
        title: trimmedTitle,
        description: description.trim() || undefined,
        priority,
        requesterName: trimmedRequesterName,
      },
      { onSuccess: handleClose },
    )
  }

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
      <DialogTitle>New research request</DialogTitle>
      <DialogContent>
        <Stack spacing={2} className="pt-2">
          <TextField
            label="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            error={!!titleError}
            helperText={titleError}
            autoFocus
            fullWidth
          />
          <TextField
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            multiline
            minRows={3}
            fullWidth
          />
          <TextField select label="Priority" value={priority} onChange={(e) => setPriority(e.target.value as Priority)} fullWidth>
            {PRIORITIES.map((p) => (
              <MenuItem key={p} value={p}>
                {p}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Your name"
            value={requesterName}
            onChange={(e) => setRequesterName(e.target.value)}
            error={!!requesterNameError}
            helperText={requesterNameError}
            fullWidth
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose}>Cancel</Button>
        <Button onClick={handleSubmit} variant="contained" loading={createRequest.isPending}>
          Create
        </Button>
      </DialogActions>
    </Dialog>
  )
}
