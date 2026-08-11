import { useDraggable } from '@dnd-kit/core'
import Card from '@mui/material/Card'
import CardActionArea from '@mui/material/CardActionArea'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { ChipProps } from '@mui/material/Chip'
import type { Priority, RequestItem } from '../../api/types'
import { useUiStore } from '../../store/uiStore'

const PRIORITY_COLOR: Record<Priority, ChipProps['color']> = {
  Low: 'default',
  Medium: 'warning',
  High: 'error',
}

interface RequestCardProps {
  request: RequestItem
  assigneeName: string | null
  isPending: boolean
}

export function RequestCard({ request, assigneeName, isPending }: RequestCardProps) {
  const openDetail = useUiStore((s) => s.openDetail)
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: request.id,
    data: { status: request.status },
    disabled: isPending,
  })

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, zIndex: 10 }
    : undefined

  return (
    <Card
      ref={setNodeRef}
      style={style}
      className={isDragging ? 'opacity-50' : isPending ? 'opacity-60' : undefined}
      {...attributes}
      {...listeners}
      sx={{ cursor: isPending ? 'wait' : 'grab', flexShrink: 0 }}
    >
      <CardActionArea onClick={() => openDetail(request.id)}>
        <CardContent>
          <Stack spacing={1}>
            <Typography variant="subtitle2" className="line-clamp-2">
              {request.title}
            </Typography>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <Chip size="small" label={request.priority} color={PRIORITY_COLOR[request.priority]} />
              {assigneeName && <Chip size="small" variant="outlined" label={assigneeName} />}
            </Stack>
            <Typography variant="caption" color="text.secondary">
              {request.requesterName}
            </Typography>
          </Stack>
        </CardContent>
      </CardActionArea>
    </Card>
  )
}
