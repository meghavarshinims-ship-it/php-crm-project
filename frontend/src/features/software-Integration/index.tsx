import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import EmployeesProvider from '@/features/employees/context/employees-context'
import SoftwareIntegration, { TwilioConnect, OpenAIConnect } from './components/softwareIntegration'
import EmailIntegration from './components/gmailoutlook'

export default function softwareIntegrationPage() {
    return (
        <EmployeesProvider>
            <PageHeader>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-sm font-funnel lg:text-xl tracking-tight mt-1">
                            Software Integration
                        </h2>
                    </div>
                </div>
            </PageHeader>
            <Main className="pt-5 flex items-center">
                <SoftwareIntegration />
                <TwilioConnect />
                {/* Email Integration Section */}
                <EmailIntegration />
                 <OpenAIConnect />
            </Main>
        </EmployeesProvider>
    )
}
