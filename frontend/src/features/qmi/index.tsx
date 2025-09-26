import { PageHeader } from "@/components/ui/page-header"
import QmiProvider from "./context/qmi-context"
import { Main } from "@/components/layout/main"
// import { EmployeesPrimaryButtons } from "./components/employees-primary-buttons"
// import { EmployeesTable } from './components/employees-table'
// import { userListSchema } from './data/schema'
// import { users } from './data/users'
// import { columns } from './components/employees-columns'
import QmiListView from "./QmiList"

export default function Qmi() {
  // const userList = userListSchema.parse(users)
  return (
    <QmiProvider>
      <PageHeader>QMI Brochure</PageHeader>
      <Main>
        <div className='flex-1 px-4 lg:flex-row lg:space-y-0 lg:space-x-12'>
          <QmiListView />
        </div>
      </Main>
    </QmiProvider>

  )
}