import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import EmployeesProvider from '@/features/employees/context/employees-context'
import ContactTable from './components/ContactTable'

export default function Contacts() {
  return (
    <EmployeesProvider>
      <PageHeader>Contact</PageHeader>
      <Main className='h-screen bg-[#F6F8FA] pt-3 pl-3'>
        <ContactTable />
      </Main>
    </EmployeesProvider>
  )
}
