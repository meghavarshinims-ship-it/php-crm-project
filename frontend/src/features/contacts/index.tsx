import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import EmployeesProvider from '@/features/employees/context/employees-context'
import ContactTable from './components/ContactTable'
import { usePermissionStore } from '@/stores/permissionStore'

export default function Contacts() {
  const industryType = usePermissionStore((state) => state.industryType)
  return (
    <EmployeesProvider>
        <PageHeader>{industryType === 'homeBuilder' ? 'Buyer' : 'Contact'}</PageHeader>
        <Main className='pt-3 pl-2 pr-1 lg:pl-0 lg:pr-2 h-screen bg-white'>
          <ContactTable/>
        </Main>
    </EmployeesProvider>
  )
}
