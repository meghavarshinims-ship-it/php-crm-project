import { Main } from '@/components/layout/main'
// import { PageHeader } from '@/components/ui/page-header'
import EmployeesProvider from '@/features/employees/context/employees-context'
import { CommunityCreations } from './components/communityCreations'

export default function communityCreations() {
    return (
        <EmployeesProvider>
            <Main className="pt-5">
                <CommunityCreations />
            </Main>
        </EmployeesProvider>
    )
}
