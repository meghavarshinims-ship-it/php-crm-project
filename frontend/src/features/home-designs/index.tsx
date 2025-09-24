import { PageHeader } from '@/components/ui/page-header'
import { getHomeColumns } from '@/components/common-table/columns/HomeDesignsColumns'
import { Main } from '@/components/layout/main'
import EmployeesProvider from '@/features/employees/context/employees-context'
import { HomeDesignsTable } from './components/HomeDesignsTable'

export default function HomeDesigns() {
  const columns = getHomeColumns({})

  return (
    <EmployeesProvider>
      <PageHeader>Home Designs</PageHeader>
      <Main className='h-screen bg-white pt-3 pl-3'>
        <HomeDesignsTable columns={columns} data={[]} />
      </Main>
    </EmployeesProvider>
  )
}
