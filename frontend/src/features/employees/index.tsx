import { PageHeader } from "@/components/ui/page-header"
import EmployeesProvider from "./context/employees-context"
import { Main } from "@/components/layout/main"
// import { EmployeesPrimaryButtons } from "./components/employees-primary-buttons"
// import { EmployeesTable } from './components/employees-table'
// import { userListSchema } from './data/schema'
// import { users } from './data/users'
// import { columns } from './components/employees-columns'
import { EmployeesDialogs } from './components/employees-dialogs'
import EmployeeLIst from "../employees/EmployeeList"
import { useTranslation } from "react-i18next"
export default function Employees() {
  const { t } = useTranslation();
  // const userList = userListSchema.parse(users)
  return (
    <EmployeesProvider>
      <PageHeader className="border-b">{t("employee.title")}</PageHeader>
      <Main className="bg-white pl-3 pt-3">
        <div className='pl-2 pr-4 pb-2 block sm:hidden'>
            <h1 className="text-lg md:text-lg lg:text-xl font-bold">{t("employee.title")} </h1>
        </div>
        <div className='flex-1 pl-2 pr-1 lg:pl-0 lg:pr-1 lg:flex-row lg:space-y-0 lg:space-x-12'>
          {/* <EmployeesTable data={userList} columns={columns} /> */}
          <EmployeeLIst />
        </div>
      </Main>
      <EmployeesDialogs />
    </EmployeesProvider>

  )
}