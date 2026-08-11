import { useMemo, useState } from 'react'
import { DndContext, type DragEndEvent, type DragStartEvent, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'
import { useChangeStatus } from '../../queries/mutations'
import { useRequestsQuery } from '../../queries/useRequestsQuery'
import { useTeamMembersQuery } from '../../queries/useTeamMembersQuery'
import type { RequestStatus } from '../../api/types'
import { KanbanColumn } from './KanbanColumn'
import { STATUS_COLUMNS, isTransitionAllowed } from './statusTransitions'

export function KanbanBoard() {
  const { data: requests, isLoading, isError } = useRequestsQuery()
  const { data: teamMembers } = useTeamMembersQuery()
  const changeStatus = useChangeStatus()

  const [activeDragStatus, setActiveDragStatus] = useState<RequestStatus | null>(null)
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set())

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }))

  const assigneeNameById = useMemo(() => {
    const map: Record<string, string> = {}
    for (const member of teamMembers ?? []) {
      map[member.id] = member.name
    }
    return map
  }, [teamMembers])

  const requestsByStatus = useMemo(() => {
    const grouped: Record<RequestStatus, typeof requests> = { New: [], InProgress: [], Done: [] } as never
    for (const request of requests ?? []) {
      grouped[request.status] = [...(grouped[request.status] ?? []), request]
    }
    return grouped
  }, [requests])

  function handleDragStart(event: DragStartEvent) {
    setActiveDragStatus((event.active.data.current?.status as RequestStatus) ?? null)
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveDragStatus(null)

    const { active, over } = event
    if (!over) return

    const fromStatus = active.data.current?.status as RequestStatus
    const toStatus = over.id as RequestStatus
    if (!isTransitionAllowed(fromStatus, toStatus)) return

    const id = active.id as string
    setPendingIds((prev) => new Set(prev).add(id))

    changeStatus.mutate(
      { id, status: toStatus },
      {
        onSettled: () => {
          setPendingIds((prev) => {
            const next = new Set(prev)
            next.delete(id)
            return next
          })
        },
      },
    )
  }

  if (isLoading) {
    return (
      <Box className="flex items-center justify-center h-full">
        <CircularProgress />
      </Box>
    )
  }

  if (isError) {
    return (
      <Box className="flex items-center justify-center h-full">
        <Typography color="text.secondary">Couldn't load requests. Try refreshing the page.</Typography>
      </Box>
    )
  }

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <Box className="grid grid-cols-1 md:grid-cols-3 gap-4 h-full min-h-0 p-4">
        {STATUS_COLUMNS.map((column) => (
          <KanbanColumn
            key={column.id}
            status={column.id}
            label={column.label}
            requests={requestsByStatus[column.id] ?? []}
            assigneeNameById={assigneeNameById}
            pendingIds={pendingIds}
            isValidDropTarget={activeDragStatus !== null && isTransitionAllowed(activeDragStatus, column.id)}
            isDragActive={activeDragStatus !== null}
          />
        ))}
      </Box>
    </DndContext>
  )
}
