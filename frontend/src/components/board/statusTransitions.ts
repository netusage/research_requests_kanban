import type { RequestStatus } from '../../api/types'

// Mirrors ResearchRequests.Application.Requests.RequestStatusTransitionRules
// on the backend. This copy is UX polish only (dims invalid drop targets
// during a drag) — the backend's copy is the actual guard. Duplicated
// intentionally, not imported: frontend and backend are separate
// deployables. See docs/DESIGN_SPEC.md §4/§8.
const ALLOWED_TRANSITIONS: Record<RequestStatus, RequestStatus[]> = {
  New: ['InProgress', 'Done'],
  InProgress: ['New', 'Done'],
  Done: [],
}

export function isTransitionAllowed(from: RequestStatus, to: RequestStatus): boolean {
  if (from === to) return false
  return ALLOWED_TRANSITIONS[from].includes(to)
}

export function getAllowedTransitions(from: RequestStatus): RequestStatus[] {
  return ALLOWED_TRANSITIONS[from]
}

export const STATUS_COLUMNS: { id: RequestStatus; label: string }[] = [
  { id: 'New', label: 'New' },
  { id: 'InProgress', label: 'In Progress' },
  { id: 'Done', label: 'Done' },
]
