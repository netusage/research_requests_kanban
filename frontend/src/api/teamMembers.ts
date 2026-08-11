import { apiClient } from './client'
import type { TeamMember } from './types'

interface ListResponse {
  items: TeamMember[]
}

export const teamMembersApi = {
  list: () => apiClient.get<ListResponse>('/team-members').then((r) => r.items),
}
