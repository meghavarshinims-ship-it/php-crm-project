import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import EmployeesProvider from '@/features/employees/context/employees-context'
import { ContactBlock } from './components/Dashboard'

export default function Contacts() {
  return (
    <EmployeesProvider>
        <PageHeader>Contact</PageHeader>
        <Main className='pt-3'>
          <ContactBlock/>
        </Main>
    </EmployeesProvider>
    
  )
}


