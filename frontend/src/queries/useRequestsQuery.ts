import { useQuery } from '@tanstack/react-query'
import { requestsApi } from '../api/requests'
import { useBoardFiltersStore } from '../store/boardFiltersStore'

// Live sync between team members via polling, not push — see
// docs/DESIGN_SPEC.md §8/§12 for why (small-team scale, no WebSocket infra in v1).
const POLL_INTERVAL_MS = 20_000

export function useRequestsQuery() {
  const status = useBoardFiltersStore((s) => s.status)
  const priority = useBoardFiltersStore((s) => s.priority)
  const sortDir = useBoardFiltersStore((s) => s.sortDir)

  return useQuery({
    queryKey: ['requests', { status, priority, sortDir }],
    queryFn: () =>
      requestsApi.list({
        status: status ?? undefined,
        priority: priority ?? undefined,
        sortDir,
      }),
    refetchInterval: POLL_INTERVAL_MS,
  })
}
