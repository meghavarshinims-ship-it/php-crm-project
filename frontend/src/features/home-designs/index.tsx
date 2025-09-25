// index.tsx (main page)
import { useState, useCallback } from 'react'
import { PageHeader } from '@/components/ui/page-header'
import { getHomeColumns } from '@/components/common-table/columns/HomeDesignsColumns'
import { Main } from '@/components/layout/main'
import EmployeesProvider from '@/features/employees/context/employees-context'
import { HomeDesignsTable } from './components/HomeDesignsTable'

export default function HomeDesigns() {
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  const [refreshFunction, setRefreshFunction] = useState<
    (() => Promise<void>) | null
  >(null)

  // Function to trigger refresh
  const triggerRefresh = useCallback(() => {
    if (refreshFunction) {
      refreshFunction()
    } else {
      // Fallback: increment trigger to force re-render
      setRefreshTrigger((prev) => prev + 1)
    }
  }, [refreshFunction])

  const handleDeleteSuccess = (id: number) => {
    // Refresh the table after successful deletion
    triggerRefresh()
  }

  const columns = getHomeColumns({
    onDeleteSuccess: handleDeleteSuccess,
  })

  // Callback to get the refresh function from child
  const handleRefreshFunction = useCallback(
    (refreshFn: () => Promise<void>) => {
      setRefreshFunction(() => refreshFn)
    },
    []
  )

  return (
    <EmployeesProvider>
      <PageHeader>Home Designs</PageHeader>
      <Main className='h-screen bg-white pt-3 pl-3'>
        <HomeDesignsTable
          columns={columns}
          data={[]}
          onRefresh={handleRefreshFunction}
          key={refreshTrigger} // Force re-render when trigger changes
        />
      </Main>
    </EmployeesProvider>
  )
}
