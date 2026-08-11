import { DndContext } from '@dnd-kit/core'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { KanbanColumn } from './KanbanColumn'

// Proves the client-side transition guard (statusTransitions.ts) actually
// reaches the DOM: a column that isn't a legal drop target for the request
// currently being dragged renders as disabled, so a drop there is a no-op
// before the mutation is ever fired. See docs/DESIGN_SPEC.md §8/§10.
describe('KanbanColumn', () => {
  it('marks itself disabled when it is not a valid drop target during a drag', () => {
    render(
      <DndContext onDragEnd={() => {}}>
        <KanbanColumn
          status="Done"
          label="Done"
          requests={[]}
          assigneeNameById={{}}
          pendingIds={new Set()}
          isValidDropTarget={false}
          isDragActive
        />
      </DndContext>,
    )

    expect(screen.getByTestId('column-Done')).toHaveAttribute('aria-disabled', 'true')
  })

  it('does not mark itself disabled when it is a valid drop target', () => {
    render(
      <DndContext onDragEnd={() => {}}>
        <KanbanColumn
          status="InProgress"
          label="In Progress"
          requests={[]}
          assigneeNameById={{}}
          pendingIds={new Set()}
          isValidDropTarget
          isDragActive
        />
      </DndContext>,
    )

    expect(screen.getByTestId('column-InProgress')).toHaveAttribute('aria-disabled', 'false')
  })

  it('is not disabled when no drag is in progress', () => {
    render(
      <DndContext onDragEnd={() => {}}>
        <KanbanColumn
          status="Done"
          label="Done"
          requests={[]}
          assigneeNameById={{}}
          pendingIds={new Set()}
          isValidDropTarget={false}
          isDragActive={false}
        />
      </DndContext>,
    )

    expect(screen.getByTestId('column-Done')).toHaveAttribute('aria-disabled', 'false')
  })
})
