import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import EmployeesProvider from '@/features/employees/context/employees-context'
import { WhatsAppBusiness } from './components/whatsAppBusiness'
import { useTranslation } from 'react-i18next'

export default function WhatsAppBusinessPage() {
    const { t } = useTranslation();

    return (
        <EmployeesProvider>
            <PageHeader>{t('whatsapp_business.title')}</PageHeader>

            <Main className="pt-5 bg-white min-h-screen">
                <div className='px-3 md:px-2 pr-4 lg:pr-0 lg:px-4 pb-2'>
                    <h1 className="text-lg md:text-lg lg:text-xl font-bold block sm:hidden">{t('whatsapp_business.title')} </h1>
                </div>
                <WhatsAppBusiness />
            </Main>
        </EmployeesProvider>
    )
}
