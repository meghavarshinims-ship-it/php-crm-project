import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import EmployeesProvider from '@/features/employees/context/employees-context'
import { BusinessProfile } from './components/businessProfile'

export default function BusinessProfilePage() {
    return (
        <EmployeesProvider>
            <PageHeader>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-sm font-funnel lg:text-xl tracking-tight mt-1">
                            Company Profile Settings
                        </h2>
                        <p className="hidden md:block font-funnel lg:text-md text-muted-foreground text-sm font-normal pt-1">
                            Manage your Company profile information & settings
                        </p>
                    </div>
                </div>

            </PageHeader>

            <Main className="pt-5 bg-white">
                <BusinessProfile />
            </Main>
        </EmployeesProvider>
    )
}
