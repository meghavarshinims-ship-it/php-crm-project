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
                <MyProfile />
            </Main>
        </EmployeesProvider>
    )
}
