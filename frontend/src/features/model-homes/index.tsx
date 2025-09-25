import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import EmployeesProvider from '@/features/employees/context/employees-context'
import { ModelHomesTable } from './components/ModelHomesTable'
import { getHomeColumns } from '@/components/common-table/columns/modelHomesColumns'

export default function ModelHomes() {

  const columns = getHomeColumns({})

  return (
    <EmployeesProvider>
      <PageHeader>Model Homes</PageHeader>
      <Main className='pt-3 pl-3 h-screen bg-white'>
        <ModelHomesTable columns={columns} data={[]} />
      </Main>
    </EmployeesProvider>
  )
}
