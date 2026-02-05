import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'

import EmployeesProvider from '@/features/employees/context/employees-context'
import { NumbersTable } from './components/numbertable'
import { useTranslation } from 'react-i18next'

export default function Phone() {
    const { t } = useTranslation()
    return (
        <EmployeesProvider>
            <PageHeader className='border-b'>{t('phone.title')}</PageHeader>

            <Main className='pt-4 pl-1 pr-1 lg:pl-0 lg:pr-2 h-screen bg-white ml-4 mr-3'>
                <div className='px-2 md:px-2 pr-4 lg:pr-0 lg:px-4 pb-2 block sm:hidden'>
                    <h1 className="text-lg md:text-lg lg:text-xl font-bold ">{t('phone.title')} </h1>
                </div>
                <NumbersTable />
            </Main>
        </EmployeesProvider>
    )
}
