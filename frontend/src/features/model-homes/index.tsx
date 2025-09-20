import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import EmployeesProvider from '@/features/employees/context/employees-context'
// import ContactTable from './components/ContactTable'

export default function ModelHomes() {
  return (
    <EmployeesProvider>
        <PageHeader>Model Homes</PageHeader>
        <Main className='pt-3 pl-3 h-screen bg-white'>
          {/* <ContactTable/> */}
        </Main>
    </EmployeesProvider>
  )
}
