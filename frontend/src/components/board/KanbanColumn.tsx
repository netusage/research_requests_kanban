import { useDroppable } from '@dnd-kit/core'
import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { RequestItem, RequestStatus } from '../../api/types'
import { RequestCard } from './RequestCard'

interface KanbanColumnProps {
  status: RequestStatus
  label: string
  requests: RequestItem[]
  assigneeNameById: Record<string, string>
  pendingIds: Set<string>
  isValidDropTarget: boolean
  isDragActive: boolean
}

export function KanbanColumn({
  status,
  label,
  requests,
  assigneeNameById,
  pendingIds,
  isValidDropTarget,
  isDragActive,
}: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: status })

  const dimmed = isDragActive && !isValidDropTarget

  return (
    <Paper
      ref={setNodeRef}
      variant="outlined"
      data-testid={`column-${status}`}
      aria-disabled={dimmed}
      className="flex flex-col min-h-0 h-full w-full"
      sx={{
        opacity: dimmed ? 0.4 : 1,
        outline: isOver && isValidDropTarget ? '2px solid' : 'none',
        outlineColor: 'primary.main',
        transition: 'opacity 120ms ease',
      }}
    >
      <Box className="p-3 border-b" sx={{ borderColor: 'divider' }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          {label} <Typography component="span" variant="body2" color="text.secondary">({requests.length})</Typography>
        </Typography>
      </Box>
      <Stack spacing={1.5} className="p-3 overflow-y-auto flex-1">
        {requests.map((request) => (
          <RequestCard
            key={request.id}
            request={request}
            assigneeName={request.assigneeId ? (assigneeNameById[request.assigneeId] ?? null) : null}
            isPending={pendingIds.has(request.id)}
          />
        ))}
        {requests.length === 0 && (
          <Typography variant="body2" color="text.secondary" className="text-center py-6">
            No requests
          </Typography>
        )}
      </Stack>
    </Paper>
  )
}
