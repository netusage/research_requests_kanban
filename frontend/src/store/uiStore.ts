import { create } from 'zustand'

export interface Toast {
  id: string
  message: string
  severity: 'error' | 'warning' | 'success'
}

interface UiState {
  detailRequestId: string | null
  openDetail: (id: string) => void
  closeDetail: () => void

  toasts: Toast[]
  pushToast: (message: string, severity?: Toast['severity']) => void
  dismissToast: (id: string) => void
}

// UI-only state: which request's detail drawer is open, and the toast
// queue. Server data (the requests themselves) lives in TanStack Query,
// never here — see docs/DESIGN_SPEC.md §8.
export const useUiStore = create<UiState>((set) => ({
  detailRequestId: null,
  openDetail: (id) => set({ detailRequestId: id }),
  closeDetail: () => set({ detailRequestId: null }),

  toasts: [],
  pushToast: (message, severity = 'error') =>
    set((state) => ({
      toasts: [...state.toasts, { id: crypto.randomUUID(), message, severity }],
    })),
  dismissToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}))
