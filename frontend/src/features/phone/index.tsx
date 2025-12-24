import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'

import EmployeesProvider from '@/features/employees/context/employees-context'
import { NumbersTable } from './components/numbertable'
import { useTranslation } from 'react-i18next'

export default function Phone() {
    const { t } = useTranslation()
    return (
        <EmployeesProvider>
            <PageHeader>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-sm font-funnel lg:text-xl tracking-tight mt-1">
                            {t('phone.title')}
                        </h2>
                    </div>
                </div>
            </PageHeader>

            <Main className='pt-4 pl-2 pr-1 lg:pl-0 lg:pr-2 h-screen bg-white ml-4 mr-3'>
                <NumbersTable />
            </Main>
        </EmployeesProvider>
    )
}
