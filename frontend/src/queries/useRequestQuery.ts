import { useQuery } from '@tanstack/react-query'
import { requestsApi } from '../api/requests'

// A single request is fetched by id rather than read out of the board's list
// query: the list is filtered and sorted, so a request can drop out of it the
// moment it is edited, which is not a reason to stop showing its details.
export function useRequestQuery(id: string | null) {
  return useQuery({
    queryKey: ['request', id],
    queryFn: () => requestsApi.getById(id as string),
    enabled: id !== null,
  })
}
