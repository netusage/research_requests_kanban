import { useMemo, useState } from 'react'
import { DndContext, type DragEndEvent, type DragStartEvent, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import { useMutationState } from '@tanstack/react-query'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'
import { CHANGE_STATUS_MUTATION_KEY, type ChangeStatusVariables, useChangeStatus } from '../../queries/mutations'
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

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }))

  // Derived from the mutation cache rather than tracked locally: overlapping
  // drags share one mutation observer, so a per-call onSettled is not
  // guaranteed to fire for a request that is superseded by a later one.
  const inFlightStatusIds = useMutationState({
    filters: { mutationKey: CHANGE_STATUS_MUTATION_KEY, status: 'pending' },
    select: (mutation) => (mutation.state.variables as ChangeStatusVariables | undefined)?.id,
  })

  const pendingIds = useMemo(
    () => new Set(inFlightStatusIds.filter((id): id is string => id !== undefined)),
    [inFlightStatusIds],
  )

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

    changeStatus.mutate({ id: active.id as string, status: toStatus })
  }

  if (isLoading) {
    return (
      <Box className="flex items-center justify-center h-full">
        <CircularProgress />
      </Box>
    )
  }

  // Only take over the screen when there is nothing to show. A failed refetch
  // while data is cached keeps the board up and reports itself in the banner.
  if (isError && !requests) {
    return (
      <Box className="flex items-center justify-center h-full">
        <Typography color="text.secondary">Couldn't load requests. Try refreshing the page.</Typography>
      </Box>
    )
  }

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <Box className="flex flex-col h-full min-h-0">
        {isError && (
          <Alert severity="warning" variant="outlined" className="mx-4 mt-4">
            Couldn't refresh the board — showing the last data we loaded.
          </Alert>
        )}
        <Box className="grid grid-cols-1 md:grid-cols-3 gap-4 flex-1 min-h-0 p-4">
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
      </Box>
    </DndContext>
  )
}
