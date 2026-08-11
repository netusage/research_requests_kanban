import { useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import CloseIcon from '@mui/icons-material/Close'
import { useAddComment, useSetAssignee } from '../../queries/mutations'
import { useRequestsQuery } from '../../queries/useRequestsQuery'
import { useTeamMembersQuery } from '../../queries/useTeamMembersQuery'
import { useUiStore } from '../../store/uiStore'

const UNASSIGNED = '__unassigned__'

export function RequestDetailDrawer() {
  const detailRequestId = useUiStore((s) => s.detailRequestId)
  const closeDetail = useUiStore((s) => s.closeDetail)

  const { data: requests } = useRequestsQuery()
  const { data: teamMembers } = useTeamMembersQuery()
  const setAssignee = useSetAssignee()
  const addComment = useAddComment()

  const [commentAuthorId, setCommentAuthorId] = useState('')
  const [commentText, setCommentText] = useState('')

  const request = requests?.find((r) => r.id === detailRequestId) ?? null
  const open = request !== null

  function handleClose() {
    setCommentText('')
    closeDetail()
  }

  function handleAssigneeChange(value: string) {
    if (!request) return
    setAssignee.mutate({ id: request.id, assigneeId: value === UNASSIGNED ? null : value })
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
      <Box className="w-96 p-4 flex flex-col h-full">
        {request && (
          <>
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Typography variant="h6" className="pr-2">
                {request.title}
              </Typography>
              <IconButton onClick={handleClose} size="small">
                <CloseIcon fontSize="small" />
              </IconButton>
            </Stack>

            <Stack direction="row" spacing={1} className="mt-2">
              <Chip size="small" label={request.status} />
              <Chip size="small" label={request.priority} />
            </Stack>

            {request.description && (
              <Typography variant="body2" color="text.secondary" className="mt-3 whitespace-pre-wrap">
                {request.description}
              </Typography>
            )}

            <Typography variant="caption" color="text.secondary" className="mt-3">
              Requested by {request.requesterName} · {new Date(request.createdAt).toLocaleString()}
            </Typography>

            <TextField
              select
              label="Assignee"
              className="mt-4"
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

            <Divider className="my-4" />

            <Typography variant="subtitle2">Comments</Typography>
            <Stack spacing={1.5} className="mt-2 overflow-y-auto flex-1">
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
                  <Typography variant="body2" className="whitespace-pre-wrap">
                    {comment.text}
                  </Typography>
                </Box>
              ))}
            </Stack>

            <Stack spacing={1} className="mt-3">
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
          </>
        )}
      </Box>
    </Drawer>
  )
}
