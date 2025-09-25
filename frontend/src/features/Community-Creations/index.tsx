import { Main } from '@/components/layout/main'
// import { PageHeader } from '@/components/ui/page-header'
import EmployeesProvider from '@/features/employees/context/employees-context'
import { CommunityCreationsTable } from './components/communtiyCreationTable'
import { getCommunityColumns } from '@/components/common-table/columns/communityCreationColumn'


export default function communityCreations() {
    const columns = getCommunityColumns({})
    
    return (
        <EmployeesProvider>
            <Main className="pt-5">
                <CommunityCreationsTable columns={columns} data={[]}/>
            </Main>
        </EmployeesProvider>
    )
}
