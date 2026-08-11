import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '../api/client'
import { requestsApi } from '../api/requests'
import type { RequestStatus } from '../api/types'
import { useUiStore } from '../store/uiStore'

function useApiErrorToast() {
  const pushToast = useUiStore((s) => s.pushToast)
  return (error: unknown) => {
    const message = error instanceof ApiError ? error.message : 'Something went wrong. Please try again.'
    pushToast(message, 'error')
  }
}

export function useCreateRequest() {
  const queryClient = useQueryClient()
  const onError = useApiErrorToast()

  return useMutation({
    mutationFn: requestsApi.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['requests'] }),
    onError,
  })
}

export function useChangeStatus() {
  const queryClient = useQueryClient()
  const onError = useApiErrorToast()

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: RequestStatus }) => requestsApi.changeStatus(id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['requests'] }),
    onError,
  })
}

export function useSetAssignee() {
  const queryClient = useQueryClient()
  const onError = useApiErrorToast()

  return useMutation({
    mutationFn: ({ id, assigneeId }: { id: string; assigneeId: string | null }) =>
      requestsApi.setAssignee(id, assigneeId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['requests'] }),
    onError,
  })
}

export function useAddComment() {
  const queryClient = useQueryClient()
  const onError = useApiErrorToast()

  return useMutation({
    mutationFn: ({ id, authorId, text }: { id: string; authorId: string; text: string }) =>
      requestsApi.addComment(id, authorId, text),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['requests'] }),
    onError,
  })
}
