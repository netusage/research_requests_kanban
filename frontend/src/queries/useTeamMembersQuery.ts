import { useQuery } from '@tanstack/react-query'
import { teamMembersApi } from '../api/teamMembers'

export function useTeamMembersQuery() {
  return useQuery({
    queryKey: ['teamMembers'],
    queryFn: teamMembersApi.list,
    staleTime: 5 * 60 * 1000, // roster is seeded/static, no need to refetch aggressively
  })
}
