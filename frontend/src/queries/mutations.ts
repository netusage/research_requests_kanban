import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '../api/client'
import { requestsApi } from '../api/requests'
import type { RequestStatus } from '../api/types'
import { useUiStore } from '../store/uiStore'

export const CHANGE_STATUS_MUTATION_KEY = ['requests', 'changeStatus']

export interface ChangeStatusVariables {
  id: string
  status: RequestStatus
}

function useApiErrorToast() {
  const pushToast = useUiStore((s) => s.pushToast)
  return (error: unknown) => {
    const message = error instanceof ApiError ? error.message : 'Something went wrong. Please try again.'
    pushToast(message, 'error')
  }
}

function useInvalidateRequests() {
  const queryClient = useQueryClient()
  return async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['requests'] }),
      queryClient.invalidateQueries({ queryKey: ['request'] }),
    ])
  }
}

export function useCreateRequest() {
  const invalidateRequests = useInvalidateRequests()
  const onError = useApiErrorToast()

  return useMutation({
    mutationFn: requestsApi.create,
    onSuccess: invalidateRequests,
    onError,
  })
}

export function useChangeStatus() {
  const invalidateRequests = useInvalidateRequests()
  const onError = useApiErrorToast()

  return useMutation({
    mutationKey: CHANGE_STATUS_MUTATION_KEY,
    mutationFn: ({ id, status }: ChangeStatusVariables) => requestsApi.changeStatus(id, status),
    onSuccess: invalidateRequests,
    onError,
  })
}

export function useSetAssignee() {
  const invalidateRequests = useInvalidateRequests()
  const onError = useApiErrorToast()

  return useMutation({
    mutationFn: ({ id, assigneeId }: { id: string; assigneeId: string | null }) =>
      requestsApi.setAssignee(id, assigneeId),
    onSuccess: invalidateRequests,
    onError,
  })
}

export function useAddComment() {
  const invalidateRequests = useInvalidateRequests()
  const onError = useApiErrorToast()

  return useMutation({
    mutationFn: ({ id, authorId, text }: { id: string; authorId: string; text: string }) =>
      requestsApi.addComment(id, authorId, text),
    onSuccess: invalidateRequests,
    onError,
  })
}
