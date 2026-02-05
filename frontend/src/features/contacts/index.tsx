import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import EmployeesProvider from '@/features/employees/context/employees-context'
import ContactTable from './components/ContactTable'
import { usePermissionStore } from '@/stores/permissionStore'
import { useTranslation } from "react-i18next";
export default function Contacts() {
  const { t } = useTranslation();
  const industryType = usePermissionStore((state) => state.industryType)
  return (
    <EmployeesProvider>
        <PageHeader className='border-b'>{industryType === 'homeBuilder' ? t("contact.buyer_page_title")  : t("contact.contacts_page_title")}</PageHeader>
        <Main className='pt-2 pl-2 pr-1 lg:pl-0 lg:pr-2 bg-white h-auto'>
          <div className='pl-2 pr-4 pb-2 block sm:hidden'>
              <h1 className="text-lg md:text-lg lg:text-xl font-bold">{industryType === 'homeBuilder' ? t("contact.buyer_page_title")  : t("contact.contacts_page_title")} </h1>
          </div>
          <ContactTable/>
        </Main>
    </EmployeesProvider>
  )
}
