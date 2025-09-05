import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import EmployeesProvider from '@/features/employees/context/employees-context'
import ContactTable from './components/ContactTable'

export default function Contacts() {
  return (
    <EmployeesProvider>
        <PageHeader>Contact</PageHeader>
        <Main className='pt-3 pl-3 h-screen bg-[#F6F8FA]'>
          <ContactTable/>
        </Main>
    </EmployeesProvider>
    
  )
}


