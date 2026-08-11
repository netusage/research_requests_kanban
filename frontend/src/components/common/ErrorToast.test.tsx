import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../api/client'
import { requestsApi } from '../../api/requests'
import { useChangeStatus } from '../../queries/mutations'
import { renderWithQueryClient } from '../../test/testUtils'
import { ErrorToast } from './ErrorToast'

vi.mock('../../api/requests', () => ({
  requestsApi: {
    changeStatus: vi.fn(),
  },
}))

// Simulates what KanbanBoard does on drop: fire the changeStatus mutation.
// Proves a rejected mutation (e.g. the backend's 409 on an illegal
// transition) reaches the user as a toast, per the error contract in
// docs/DESIGN_SPEC.md §9 — not that the card never moved in the first
// place, since it's never optimistically moved to begin with.
function ChangeStatusHarness() {
  const changeStatus = useChangeStatus()
  return (
    <>
      <button onClick={() => changeStatus.mutate({ id: 'req-1', status: 'New' })}>trigger</button>
      <ErrorToast />
    </>
  )
}

describe('mutation error -> toast', () => {
  it('shows a toast when a status change is rejected by the API', async () => {
    vi.mocked(requestsApi.changeStatus).mockRejectedValue(
      new ApiError('Cannot move a request from Done to New.', 'INVALID_STATUS_TRANSITION', 409),
    )

    const user = userEvent.setup()
    renderWithQueryClient(<ChangeStatusHarness />)

    await user.click(screen.getByRole('button', { name: 'trigger' }))

    expect(await screen.findByText('Cannot move a request from Done to New.')).toBeInTheDocument()
  })
})
