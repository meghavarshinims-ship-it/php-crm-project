import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import EmployeesProvider from '@/features/employees/context/employees-context'
import UserRole from './components/UserRole'
import { useTranslation } from 'react-i18next'

export default function userRole() {
    const { t } = useTranslation();
    return (
        <EmployeesProvider>
            <PageHeader className='border-b'>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-sm  lg:text-xl tracking-tight mt-1">
                            {t('user_role.title')}
                        </h2>
                    </div>
                </div>
            </PageHeader>

            <Main className="pt-5 bg-white pl-4 pr-3 min-h-screen">
                <div className='px-0 pr-4 pb-2 block sm:hidden'>
                    <h1 className="text-lg md:text-lg lg:text-xl font-bold">{t('user_role.title')} </h1>
                </div>
                <UserRole />
            </Main>
        </EmployeesProvider>
    )
}
