import { Main } from '@/components/layout/main'
// import { PageHeader } from '@/components/ui/page-header'
import EmployeesProvider from '@/features/employees/context/employees-context'
import HomeDesign from './components/homeDesign'

export default function homeDesign() {
    return (
        <EmployeesProvider>
            <Main className="pt-5">
                <HomeDesign />
            </Main>
        </EmployeesProvider>
    )
}
