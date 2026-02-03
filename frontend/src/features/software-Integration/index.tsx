import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import EmployeesProvider from '@/features/employees/context/employees-context'
import SoftwareIntegration, { TwilioConnect, OpenAIConnect, GeminiConnect, SendGridConnect, GoogleMeetConnect, GoogleMapsConnectWrapper, TeamsConnect, SlackConnect, ZoomConnect, GoogleDriveConnect, DropboxConnect } from './components/softwareIntegration'
import EmailIntegration from './components/gmailoutlook'
import { IntegrationProvider } from './dialogs/IntegrationContext'
import OutlookIntegration from './components/outlookIntegration'
import LinqhiveCard from './components/linqhiveCard'
import { usePermissionStore } from '@/stores/permissionStore'
import StripeConnect from './components/StripeConnect'
import { useTranslation } from 'react-i18next'
import { IMAPSMTPConnect } from './components/IMAPSMTPConnect'
import { ShopifyConnect } from './components/ShopifyConnect'
// import FacebookConnect from './components/Facebook'

export default function SoftwareIntegrationPage() {
    const { t } = useTranslation();
    const role = usePermissionStore((state) => state.role);
    return (
        <EmployeesProvider>
            <IntegrationProvider>
                <PageHeader className='border-b'>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h2 className="text-sm  lg:text-xl tracking-tight mt-1">
                                {t('software_integration.title')}
                            </h2>
                        </div>
                    </div>
                </PageHeader>
                <Main className="pt-5 grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4 bg-white pl-4 pr-4">
                    <div className='px-2 md:px-2 pr-4 lg:pr-0 lg:px-4 pb-0 block sm:hidden'>
                        <h1 className="text-lg md:text-lg lg:text-xl font-bold ">{t('software_integration.title')} </h1>
                    </div>
                    {["super_admin", "administrator"].includes(role.slug) && (
                        <>
                            <TwilioConnect />
                            <SoftwareIntegration />
                            <OpenAIConnect />
                            <GeminiConnect />
                            <StripeConnect />
                            <ShopifyConnect />
                            <GoogleMapsConnectWrapper />
                        </>
                    )}
                    <EmailIntegration />
                    <OutlookIntegration />
                    <GoogleMeetConnect />
                    <GoogleDriveConnect />
                    <DropboxConnect />
                    <TeamsConnect />
                    <SlackConnect />
                    <ZoomConnect />
                    <IMAPSMTPConnect />
                    {/* <FacebookConnect /> */}
                    <SendGridConnect />
                    {["general_user", "super_admin", "administrator"].includes(role.slug) && <LinqhiveCard />}
                </Main>
            </IntegrationProvider>
        </EmployeesProvider>
    )
}
