import { Main } from '@/components/layout/main'
import EmployeesProvider from '@/features/employees/context/employees-context'
import EdificeCard from './sites'
import { PageHeader } from '@/components/ui/page-header'
import { useTranslation } from 'react-i18next'

export default function Sites() {
    const { t } = useTranslation();
    return (
        <EmployeesProvider>
            <PageHeader className='border-b'>
               { t('sites.title') }
               <p className='text-xs font-normal text-[#64748B]'>{t('sites.description')}</p>
            </PageHeader>
            
            {/* </Card> */}
            <Main className='pt-3 pl-3 bg-white grid gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3'>
                <div className='px-0 block sm:hidden'>
                    <h1 className="text-lg md:text-lg lg:text-xl font-bold">{ t('sites.title') } </h1>
                    <p className='text-xs font-normal text-[#64748B]'>{t('sites.description')}</p>
                </div>
                <EdificeCard />
            </Main>
        </EmployeesProvider>
    )
}
