import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import EmployeesProvider from '@/features/employees/context/employees-context'
import { ModelHomesTable } from './components/ModelHomesTable'
import { getHomeColumns } from '@/components/common-table/columns/modelHomesColumns'
import { useState } from 'react'

export default function ModelHomes() {

  const [addOption, setAddOption] = useState<number | undefined>(undefined);

  const columns = getHomeColumns({setAddOption})

  return (
    <EmployeesProvider>
      <PageHeader>Model Homes</PageHeader>
      <Main className='pt-3 pl-3 h-screen bg-white'>
        <ModelHomesTable addOption={addOption} columns={columns} data={[]} />
      </Main>
    </EmployeesProvider>
  )
}
