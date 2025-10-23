// index.tsx (main page)
import { PageHeader } from '@/components/ui/page-header'
import { useState } from 'react'
import { getHomeColumns } from '@/components/common-table/columns/HomeDesignsColumns'
import { Main } from '@/components/layout/main'
import EmployeesProvider from '@/features/employees/context/employees-context'
import { HomeDesignsTable } from './components/HomeDesignsTable'

export default function HomeDesigns() {

    const [deleteRefresh, setDeleteRefresh] = useState(0)

  const handleDeleteSuccess = (id: number) => {
    setDeleteRefresh(id)
   
  }

  const columns = getHomeColumns({
    onDeleteSuccess: handleDeleteSuccess,
  })



  return (
    <EmployeesProvider>
      <PageHeader>Home Designs</PageHeader>
      <Main className='h-screen bg-white py-6 pl-2 pr-1 lg:pl-0 lg:pr-2'>
        <HomeDesignsTable
          columns={columns}
          data={[]}
          refreshTrigger={deleteRefresh}
        />
      </Main>
    </EmployeesProvider>
  )
}
