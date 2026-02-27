import { useTranslation } from 'react-i18next'
import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import ServiceRequestTable from './components/ServiceRequestTable'

export default function ServiceRequest() {
    const { t } = useTranslation()

    return (
        <>
            <PageHeader className='border-b'>
                {t('service_request.title')}
            </PageHeader>
            <Main className="bg-white flex-1 overflow-hidden p-0 m-0">
                <div className='px-2 pt-3 pb-2 block sm:hidden'>
                    <h1 className="text-lg md:text-lg lg:text-xl font-bold">{t('service_request.title')}</h1>
                </div>
                <div className='flex flex-col h-full overflow-hidden'>
                    <ServiceRequestTable />
                </div>
            </Main>
        </>
    )
}
