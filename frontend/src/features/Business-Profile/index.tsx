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
                        <h2 className="text-sm lg:text-2xl tracking-tight font-[IBM Plex Sans] mt-1">
                            Business Profile Settings
                        </h2>
                        <p className="hidden md:block lg:text-md text-muted-foreground font-[IBM Plex Sans] text-xs pt-2">
                            Manage your business profile information & settings
                        </p>
                    </div>
                </div>

            </PageHeader>

            <Main className="pt-5">
                <BusinessProfile />
            </Main>
        </EmployeesProvider>
    )
}
