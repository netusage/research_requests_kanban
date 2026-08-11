import Box from '@mui/material/Box'
import { KanbanBoard } from './components/board/KanbanBoard'
import { ErrorToast } from './components/common/ErrorToast'
import { FilterBar } from './components/filters/FilterBar'
import { RequestDetailDrawer } from './components/request/RequestDetailDrawer'

function App() {
  return (
    <Box className="flex flex-col h-full min-h-0">
      <FilterBar />
      <Box className="flex-1 min-h-0">
        <KanbanBoard />
      </Box>
      <RequestDetailDrawer />
      <ErrorToast />
    </Box>
  )
}

export default App
