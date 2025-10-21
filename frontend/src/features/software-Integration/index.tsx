import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import EmployeesProvider from '@/features/employees/context/employees-context'
import SoftwareIntegration, { TwilioConnect, OpenAIConnect, GeminiConnect, SendGridConnect } from './components/softwareIntegration'
import EmailIntegration from './components/gmailoutlook'
import { IntegrationProvider } from './dialogs/IntegrationContext'
import OutlookIntegration from './components/outlookIntegration'
import LinqhiveCard from './components/linqhiveCard'
import { usePermissionStore } from '@/stores/permissionStore'

export default function softwareIntegrationPage() {
    const role = usePermissionStore((state) => state.role);
    return (
        <EmployeesProvider>
            <IntegrationProvider>
                <PageHeader>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h2 className="text-sm font-funnel lg:text-xl tracking-tight mt-1">
                                Software Integration
                            </h2>
                        </div>
                    </div>
                </PageHeader>
                <Main className="pt-5 grid gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3">
                    {/* {["super_admin", "administrator"].includes(role.slug) && (
                        <>
                            <TwilioConnect />
                            <SendGridConnect />
                            <SoftwareIntegration />
                            <OpenAIConnect />
                            <GeminiConnect />
                        </>
                    )}
                    <EmailIntegration />
                    <OutlookIntegration />
                    {["general_user"].includes(role.slug) && <LinqhiveCard />}
                     */}


                    {/* Admin & Super Admin Section */}
                    {["super_admin", "administrator"].includes(role.slug) && (
                        <>
                        <TwilioConnect />
                        <SendGridConnect />
                        <SoftwareIntegration />
                        <OpenAIConnect />
                        <GeminiConnect />
                        <LinqhiveCard /> {/* Added here for admins */}
                        </>
                    )}

                    {/* Common Integrations */}
                    <EmailIntegration />
                    <OutlookIntegration />

                    {/* General User Section */}
                    {role.slug === "general_user" && <LinqhiveCard />}

                </Main>
                
                {/* {["general_user"].includes(role.slug) &&
                    (<div className="pt-1 pb-8 px-4 grid gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3">
                        <LinqhiveCard />
                    </div>)
                } */}


            </IntegrationProvider>
        </EmployeesProvider>
    )
}
