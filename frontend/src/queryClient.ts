import { QueryClient } from '@tanstack/react-query'

// Query/mutation defaults centralized here. Individual queries (e.g. the
// requests list) opt into a refetchInterval on top of these for live sync
// between team members — see queries/useRequestsQuery.ts.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: true,
      retry: 1,
    },
  },
})
