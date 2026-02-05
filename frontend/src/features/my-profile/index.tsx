import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import EmployeesProvider from '@/features/employees/context/employees-context'
import MyProfile from './components/MyProfile'
import { useTranslation } from "react-i18next"


export default function MyProfiles() {
    const { t } = useTranslation();
    return (
        <EmployeesProvider>
            <PageHeader className='border-b'>
               {t("user_profile.header_user_profile")}
            </PageHeader>
            <Main className='pt-0 bg-white'>
                <div className='pb-3 pl-3 pt-3 block sm:hidden'>
                    <h1 className="text-lg md:text-lg lg:text-xl font-bold ">{t("user_profile.header_user_profile")} </h1>
                </div>
                <MyProfile />
            </Main>
        </EmployeesProvider>
    )
}
