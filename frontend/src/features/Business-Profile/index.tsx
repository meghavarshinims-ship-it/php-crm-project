import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import EmployeesProvider from '@/features/employees/context/employees-context'
import { BusinessProfile } from './components/businessProfile'
import { useTranslation } from "react-i18next"


export default function BusinessProfilePage() {
      const { t } = useTranslation();
    
    return (
        <EmployeesProvider>
            <PageHeader className='border-b'>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-sm lg:text-xl tracking-tight mt-1 hidden md:block">
                            {t("bussiness_profile.company_profile_heading")}
                            
                        </h2>
                        <p className="hidden md:hidden lg:text-md text-muted-foreground text-sm font-normal pt-1">
                           {t("bussiness_profile.company_profile_desc")}
                        </p>
                    </div>
                </div>
            </PageHeader>

            <Main className="pt-3 bg-white">
                <div className='px-3 md:px-2 pr-4 lg:pr-0 lg:px-4 pb-2 block sm:hidden'>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h2 className="text-xl font-semibold tracking-tight mt-1">
                                {t("bussiness_profile.company_profile_heading")}
                                
                            </h2>
                            <p className="lg:text-md text-muted-foreground text-sm font-normal pt-1">
                            {t("bussiness_profile.company_profile_desc")}
                            </p>
                        </div>
                    </div>
                </div>
                <BusinessProfile />
            </Main>
        </EmployeesProvider>
    )
}
