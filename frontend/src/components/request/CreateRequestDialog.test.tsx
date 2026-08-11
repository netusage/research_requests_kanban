import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { requestsApi } from '../../api/requests'
import { renderWithQueryClient } from '../../test/testUtils'
import { CreateRequestDialog } from './CreateRequestDialog'

vi.mock('../../api/requests', () => ({
  requestsApi: {
    create: vi.fn(),
  },
}))

describe('CreateRequestDialog', () => {
  it('blocks submission and shows a validation error when the title is empty', async () => {
    const user = userEvent.setup()
    renderWithQueryClient(<CreateRequestDialog open onClose={vi.fn()} />)

    await user.type(screen.getByLabelText(/your name/i), 'Jane Doe')
    await user.click(screen.getByRole('button', { name: /^create$/i }))

    expect(await screen.findByText('Title is required.')).toBeInTheDocument()
    expect(requestsApi.create).not.toHaveBeenCalled()
  })

  it('submits with a valid payload', async () => {
    vi.mocked(requestsApi.create).mockResolvedValue({
      id: '1',
      title: 'Clean dataset',
      description: null,
      priority: 'Medium',
      status: 'New',
      requesterName: 'Jane Doe',
      assigneeId: null,
      comments: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })

    const user = userEvent.setup()
    const onClose = vi.fn()
    renderWithQueryClient(<CreateRequestDialog open onClose={onClose} />)

    await user.type(screen.getByLabelText(/^title$/i), 'Clean dataset')
    await user.type(screen.getByLabelText(/your name/i), 'Jane Doe')
    await user.click(screen.getByRole('button', { name: /^create$/i }))

    await vi.waitFor(() => expect(requestsApi.create).toHaveBeenCalled())
    expect(vi.mocked(requestsApi.create).mock.calls[0][0]).toEqual({
      title: 'Clean dataset',
      description: undefined,
      priority: 'Medium',
      requesterName: 'Jane Doe',
    })
  })
})
