import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import EmployeesProvider from '@/features/employees/context/employees-context'
import MyProfile from './components/MyProfile'

export default function MyProfiles() {
    return (
        <EmployeesProvider>
            <PageHeader><h2 className="text-sm font-funnel lg:text-xl tracking-tight mt-1">
                User Profile
            </h2></PageHeader>
            <Main className='pt-3 '>
                <MyProfile />
            </Main>
        </EmployeesProvider>
    )
}
