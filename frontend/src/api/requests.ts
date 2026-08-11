import { apiClient } from './client'
import type { CreateRequestInput, ListRequestsParams, RequestItem, RequestStatus } from './types'

interface ListResponse {
  items: RequestItem[]
}

function buildListQuery(params: ListRequestsParams): string {
  const search = new URLSearchParams()
  if (params.status) search.set('status', params.status)
  if (params.priority) search.set('priority', params.priority)
  if (params.sortDir) search.set('sortDir', params.sortDir)
  const query = search.toString()
  return query ? `?${query}` : ''
}

export const requestsApi = {
  list: (params: ListRequestsParams) =>
    apiClient.get<ListResponse>(`/requests${buildListQuery(params)}`).then((r) => r.items),

  getById: (id: string) => apiClient.get<RequestItem>(`/requests/${id}`),

  create: (input: CreateRequestInput) => apiClient.post<RequestItem>('/requests', input),

  changeStatus: (id: string, status: RequestStatus) =>
    apiClient.patch<RequestItem>(`/requests/${id}/status`, { status }),

  setAssignee: (id: string, assigneeId: string | null) =>
    apiClient.patch<RequestItem>(`/requests/${id}/assignee`, { assigneeId }),

  addComment: (id: string, authorId: string, text: string) =>
    apiClient.post<RequestItem>(`/requests/${id}/comments`, { authorId, text }),
}
