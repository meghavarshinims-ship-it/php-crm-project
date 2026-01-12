import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import EmployeesProvider from '@/features/employees/context/employees-context'
import { WhatsAppBusiness } from './components/whatsAppBusiness'
import { useTranslation } from 'react-i18next'

export default function WhatsAppBusinessPage() {
    const { t } = useTranslation();

    return (
        <EmployeesProvider>
            <PageHeader>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-sm  lg:text-xl tracking-tight mt-1">
                            {t('whatsapp_business.title')}
                        </h2>
                    </div>
                </div>
            </PageHeader>

            <Main className="pt-5 bg-white min-h-screen">
                <WhatsAppBusiness />
            </Main>
        </EmployeesProvider>
    )
}
