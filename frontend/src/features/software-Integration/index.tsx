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
    const isAdmin = ["super_admin", "administrator"].includes(role.slug);
    const hasLinqHive = ["general_user", "super_admin", "administrator"].includes(role.slug);

    const gridClass = "grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4";
    const sectionContainerClass = "flex flex-col gap-3";
    const sectionHeaderClass = "flex flex-col gap-1";
    const sectionTitleClass = "text-lg font-bold text-slate-900";
    const sectionDescClass = "text-sm text-slate-500";

    return (
        <EmployeesProvider>
            <IntegrationProvider>
                <PageHeader className='border-b'>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h2 className="text-sm lg:text-xl tracking-tight mt-1">
                                {t('software_integration.title')}
                            </h2>
                        </div>
                    </div>
                </PageHeader>
                <Main className="pt-6 pb-10 px-6 flex flex-col gap-10 bg-white overflow-y-auto">
                    <div className='block sm:hidden mb-4'>
                        <h1 className="text-lg font-bold">{t('software_integration.title')} </h1>
                    </div>

                    {/* 1. Communication & Messaging */}
                    <section className={sectionContainerClass}>
                        <div className={sectionHeaderClass}>
                            <h3 className={sectionTitleClass}>Communication & Messaging</h3>
                            <p className={sectionDescClass}>Used for customer communication, notifications, and chats.</p>
                        </div>
                        <div className={gridClass}>
                            {isAdmin && <SoftwareIntegration />}
                            {isAdmin && <TwilioConnect />}
                            <TeamsConnect />
                            <GoogleMeetConnect />
                            <ZoomConnect />
                            <SlackConnect />
                        </div>
                    </section>

                    {/* 2. Email & Mail Services */}
                    <section className={sectionContainerClass}>
                        <div className={sectionHeaderClass}>
                            <h3 className={sectionTitleClass}>Email & Mail Services</h3>
                            <p className={sectionDescClass}>For sending, receiving, and managing emails.</p>
                        </div>
                        <div className={gridClass}>
                            <EmailIntegration />
                            <OutlookIntegration />
                            <IMAPSMTPConnect />
                            <SendGridConnect />
                        </div>
                    </section>

                    {/* 7. Cloud Storage & File Management */}
                    <section className={sectionContainerClass}>
                        <div className={sectionHeaderClass}>
                            <h3 className={sectionTitleClass}>Cloud Storage & File Management</h3>
                            <p className={sectionDescClass}>Manage and sync files from cloud providers.</p>
                        </div>
                        <div className={gridClass}>
                            <GoogleDriveConnect />
                            <DropboxConnect />
                        </div>
                    </section>

                    {/* 3. AI & Automation */}
                    {isAdmin && (
                        <section className={sectionContainerClass}>
                            <div className={sectionHeaderClass}>
                                <h3 className={sectionTitleClass}>AI & Automation</h3>
                                <p className={sectionDescClass}>Power AI workflows, chatbots, and intelligent automation.</p>
                            </div>
                            <div className={gridClass}>
                                <OpenAIConnect />
                                <GeminiConnect />
                            </div>
                        </section>
                    )}

                    {/* 4. Payments & Billing */}
                    {isAdmin && (
                        <section className={sectionContainerClass}>
                            <div className={sectionHeaderClass}>
                                <h3 className={sectionTitleClass}>Payments & Billing</h3>
                                <p className={sectionDescClass}>Handle online payments and subscriptions.</p>
                            </div>
                            <div className={gridClass}>
                                <StripeConnect />
                            </div>
                        </section>
                    )}

                    {/* 5. E-commerce & Sales */}
                    {isAdmin && (
                        <section className={sectionContainerClass}>
                            <div className={sectionHeaderClass}>
                                <h3 className={sectionTitleClass}>E-commerce & Sales</h3>
                                <p className={sectionDescClass}>Sync products, customers, and orders.</p>
                            </div>
                            <div className={gridClass}>
                                <ShopifyConnect />
                            </div>
                        </section>
                    )}

                    {/* 6. Maps & Location Services */}
                    {isAdmin && (
                        <section className={sectionContainerClass}>
                            <div className={sectionHeaderClass}>
                                <h3 className={sectionTitleClass}>Maps & Location Services</h3>
                                <p className={sectionDescClass}>For location-based features and routing.</p>
                            </div>
                            <div className={gridClass}>
                                <GoogleMapsConnectWrapper />
                            </div>
                        </section>
                    )}

                    {/* 8. Professional Networks & Profiles */}
                    {hasLinqHive && (
                        <section className={sectionContainerClass}>
                            <div className={sectionHeaderClass}>
                                <h3 className={sectionTitleClass}>Professional Networks & Profiles</h3>
                                <p className={sectionDescClass}>Sync professional identity and business data.</p>
                            </div>
                            <div className={gridClass}>
                                <LinqhiveCard />
                            </div>
                        </section>
                    )}

                </Main>
            </IntegrationProvider>
        </EmployeesProvider>
    )
}
