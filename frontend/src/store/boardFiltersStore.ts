import { create } from 'zustand'
import type { Priority, RequestStatus } from '../api/types'

interface BoardFiltersState {
  status: RequestStatus | null
  priority: Priority | null
  sortDir: 'asc' | 'desc'
  setStatus: (status: RequestStatus | null) => void
  setPriority: (priority: Priority | null) => void
  setSortDir: (sortDir: 'asc' | 'desc') => void
}

// UI-only state (which filters/sort are selected) — never server data.
// Feeds directly into the TanStack Query key for the requests list.
export const useBoardFiltersStore = create<BoardFiltersState>((set) => ({
  status: null,
  priority: null,
  sortDir: 'desc',
  setStatus: (status) => set({ status }),
  setPriority: (priority) => set({ priority }),
  setSortDir: (sortDir) => set({ sortDir }),
}))
