export type Priority = 'Low' | 'Medium' | 'High'
export type RequestStatus = 'New' | 'InProgress' | 'Done'

export interface Comment {
  id: string
  authorId: string
  text: string
  createdAt: string
}

export interface RequestItem {
  id: string
  title: string
  description: string | null
  priority: Priority
  status: RequestStatus
  requesterName: string
  assigneeId: string | null
  comments: Comment[]
  createdAt: string
  updatedAt: string
}

export interface TeamMember {
  id: string
  name: string
  active: boolean
}

export interface CreateRequestInput {
  title: string
  description?: string
  priority: Priority
  requesterName: string
}

export interface ListRequestsParams {
  status?: RequestStatus
  priority?: Priority
  sortDir?: 'asc' | 'desc'
}
