import { PageHeader } from "@/components/ui/page-header"
import QmiProvider from "./context/qmi-context"
import { Main } from "@/components/layout/main"
// import { EmployeesPrimaryButtons } from "./components/employees-primary-buttons"
// import { EmployeesTable } from './components/employees-table'
// import { userListSchema } from './data/schema'
// import { users } from './data/users'
// import { columns } from './components/employees-columns'
import QmiListView from "./QmiList"
import { useTranslation } from "react-i18next"


export default function Qmi() {
  const { t } = useTranslation()
  // const userList = userListSchema.parse(users)
  return (
    <QmiProvider>
      <PageHeader className="border-b">{t('qmi.title')}</PageHeader>
      <Main>
        <div className='flex-1 pl-2 pr-0 lg:pl-3 lg:pr-3 lg:flex-row lg:space-y-0 lg:space-x-12'>
          <div className='px-2 md:px-2 pr-4 lg:pr-0 lg:px-4 pb-0 block sm:hidden'>
            <h1 className="text-lg md:text-lg lg:text-xl font-bold ">{t('qmi.title')}</h1>
          </div>
          <QmiListView />
        </div>
      </Main>
    </QmiProvider>

  )
}