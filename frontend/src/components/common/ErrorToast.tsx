import Alert from '@mui/material/Alert'
import Snackbar from '@mui/material/Snackbar'
import { useUiStore } from '../../store/uiStore'

// Non-destructive by design: dismissible, doesn't block the UI, and never
// clears in-progress input elsewhere on the page. See docs/DESIGN_SPEC.md §9.
export function ErrorToast() {
  const toasts = useUiStore((s) => s.toasts)
  const dismissToast = useUiStore((s) => s.dismissToast)

  const current = toasts[0] ?? null

  return (
    <Snackbar
      open={current !== null}
      autoHideDuration={5000}
      onClose={() => current && dismissToast(current.id)}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
    >
      {current ? (
        <Alert severity={current.severity} onClose={() => dismissToast(current.id)} variant="filled">
          {current.message}
        </Alert>
      ) : undefined}
    </Snackbar>
  )
}
