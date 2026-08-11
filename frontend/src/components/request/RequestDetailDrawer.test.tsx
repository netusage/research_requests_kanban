import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { requestsApi } from '../../api/requests'
import type { RequestItem } from '../../api/types'
import { useBoardFiltersStore } from '../../store/boardFiltersStore'
import { useUiStore } from '../../store/uiStore'
import { renderWithQueryClient } from '../../test/testUtils'
import { RequestDetailDrawer } from './RequestDetailDrawer'

vi.mock('../../api/requests', () => ({
  requestsApi: {
    getById: vi.fn(),
    list: vi.fn(),
  },
}))

vi.mock('../../api/teamMembers', () => ({
  teamMembersApi: {
    list: vi.fn().mockResolvedValue([{ id: 'member-1', name: 'Dana Cohen', active: true }]),
  },
}))

const inProgressRequest: RequestItem = {
  id: 'req-1',
  title: 'Clean up dataset X',
  description: null,
  priority: 'High',
  status: 'InProgress',
  requesterName: 'Jane Doe',
  assigneeId: null,
  comments: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
}

describe('RequestDetailDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useUiStore.setState({ detailRequestId: null })
  })

  // The board's list query is filtered and sorted, so a request can drop out of
  // it the moment its status changes. The drawer must not lose its subject —
  // or its visibility — because of that.
  it('stays open and renders the request even when it is outside the board filter', async () => {
    useBoardFiltersStore.setState({ status: 'New' })
    vi.mocked(requestsApi.list).mockResolvedValue([])
    vi.mocked(requestsApi.getById).mockResolvedValue(inProgressRequest)

    useUiStore.setState({ detailRequestId: 'req-1' })
    renderWithQueryClient(<RequestDetailDrawer />)

    expect(await screen.findByText('Clean up dataset X')).toBeInTheDocument()
    expect(requestsApi.getById).toHaveBeenCalledWith('req-1')
  })

  it('renders nothing while no request is selected', () => {
    renderWithQueryClient(<RequestDetailDrawer />)

    expect(screen.queryByText('Clean up dataset X')).not.toBeInTheDocument()
    expect(requestsApi.getById).not.toHaveBeenCalled()
  })
})
