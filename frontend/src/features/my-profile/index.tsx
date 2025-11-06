import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import EmployeesProvider from '@/features/employees/context/employees-context'
import MyProfile from './components/MyProfile'

export default function MyProfiles() {
    return (
        <EmployeesProvider>
            <PageHeader>
                User Profile
            </PageHeader>
            <Main className='pt-3 bg-white'>
                <MyProfile />
            </Main>
        </EmployeesProvider>
    )
}
