import { useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Divider from '@mui/material/Divider'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import CloseIcon from '@mui/icons-material/Close'
import type { RequestStatus } from '../../api/types'
import { useAddComment, useChangeStatus, useSetAssignee } from '../../queries/mutations'
import { useRequestQuery } from '../../queries/useRequestQuery'
import { useTeamMembersQuery } from '../../queries/useTeamMembersQuery'
import { useUiStore } from '../../store/uiStore'
import { STATUS_COLUMNS, getAllowedTransitions } from '../board/statusTransitions'

const UNASSIGNED = '__unassigned__'
const statusLabel = (status: RequestStatus) => STATUS_COLUMNS.find((c) => c.id === status)?.label ?? status

export function RequestDetailDrawer() {
  const detailRequestId = useUiStore((s) => s.detailRequestId)
  const closeDetail = useUiStore((s) => s.closeDetail)

  const { data: request, isLoading, isError } = useRequestQuery(detailRequestId)
  const { data: teamMembers } = useTeamMembersQuery()
  const setAssignee = useSetAssignee()
  const addComment = useAddComment()
  const changeStatus = useChangeStatus()

  const [commentAuthorId, setCommentAuthorId] = useState('')
  const [commentText, setCommentText] = useState('')

  // Driven by the store alone — whether the request is loaded, or still
  // matches the board's filters, must not decide the drawer's visibility.
  const open = detailRequestId !== null

  function handleClose() {
    setCommentText('')
    closeDetail()
  }

  function handleAssigneeChange(value: string) {
    if (!request) return
    setAssignee.mutate({ id: request.id, assigneeId: value === UNASSIGNED ? null : value })
  }

  function handleStatusChange(status: RequestStatus) {
    if (!request || status === request.status) return
    changeStatus.mutate({ id: request.id, status })
  }

  function handleAddComment() {
    if (!request || !commentAuthorId || !commentText.trim()) return
    addComment.mutate(
      { id: request.id, authorId: commentAuthorId, text: commentText.trim() },
      { onSuccess: () => setCommentText('') },
    )
  }

  const memberName = (id: string) => teamMembers?.find((m) => m.id === id)?.name ?? 'Unknown';

  return (
    <Drawer anchor="right" open={open} onClose={handleClose}>
      <Box className="w-96 flex flex-col h-full" sx={{ p: 2 }}>
        {isLoading && (
          <Box className="flex items-center justify-center h-full">
            <CircularProgress />
          </Box>
        )}

        {isError && (
          <Stack spacing={2}>
            <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
              <IconButton onClick={handleClose} size="small">
                <CloseIcon fontSize="small" />
              </IconButton>
            </Stack>
            <Typography color="text.secondary">Couldn't load this request. Try opening it again.</Typography>
          </Stack>
        )}

        {request && (
          <Stack spacing={2.5} sx={{ height: '100%' }}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Typography variant="h6" className="pr-2">
                {request.title}
              </Typography>
              <IconButton onClick={handleClose} size="small">
                <CloseIcon fontSize="small" />
              </IconButton>
            </Stack>

            <Chip size="small" label={request.priority} sx={{ alignSelf: 'flex-start' }} />

            <TextField
              select
              label="Status"
              value={request.status}
              onChange={(e) => handleStatusChange(e.target.value as RequestStatus)}
              disabled={changeStatus.isPending || getAllowedTransitions(request.status).length === 0}
              helperText={
                getAllowedTransitions(request.status).length === 0
                  ? 'Done requests are final and cannot be moved.'
                  : undefined
              }
              fullWidth
            >
              <MenuItem value={request.status}>{statusLabel(request.status)}</MenuItem>
              {getAllowedTransitions(request.status).map((status) => (
                <MenuItem key={status} value={status}>
                  {statusLabel(status)}
                </MenuItem>
              ))}
            </TextField>

            {request.description && (
              <Typography variant="body2" color="text.secondary" className="whitespace-pre-wrap">
                {request.description}
              </Typography>
            )}

            <Typography variant="caption" color="text.secondary">
              Requested by {request.requesterName} · {new Date(request.createdAt).toLocaleString()}
            </Typography>

            <TextField
              select
              label="Assignee"
              value={request.assigneeId ?? UNASSIGNED}
              onChange={(e) => handleAssigneeChange(e.target.value)}
              disabled={setAssignee.isPending}
              fullWidth
            >
              <MenuItem value={UNASSIGNED}>Unassigned</MenuItem>
              {teamMembers?.map((member) => (
                <MenuItem key={member.id} value={member.id}>
                  {member.name}
                </MenuItem>
              ))}
            </TextField>

            <Divider />

            <Typography variant="subtitle2">Comments</Typography>
            <Stack spacing={1.5} className="overflow-y-auto flex-1">
              {request.comments.length === 0 && (
                <Typography variant="body2" color="text.secondary">
                  No comments yet.
                </Typography>
              )}
              {request.comments.map((comment) => (
                <Box key={comment.id} className="border rounded p-2" sx={{ borderColor: 'divider' }}>
                  <Typography variant="caption" color="text.secondary">
                    {memberName(comment.authorId)} · {new Date(comment.createdAt).toLocaleString()}
                  </Typography>
                  <Typography variant="body2" className="whitespace-pre-wrap mt-0.5">
                    {comment.text}
                  </Typography>
                </Box>
              ))}
            </Stack>

            <Stack spacing={1} sx={{ mb: 2 }}>
              <TextField
                select
                label="Comment as"
                size="small"
                value={commentAuthorId}
                onChange={(e) => setCommentAuthorId(e.target.value)}
                fullWidth
              >
                {teamMembers?.map((member) => (
                  <MenuItem key={member.id} value={member.id}>
                    {member.name}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label="Add a comment"
                size="small"
                multiline
                minRows={2}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                fullWidth
              />
              <Button
                variant="contained"
                size="small"
                onClick={handleAddComment}
                disabled={!commentAuthorId || !commentText.trim()}
                loading={addComment.isPending}
              >
                Add comment
              </Button>
            </Stack>
          </Stack>
        )}
      </Box>
    </Drawer>
  )
}
