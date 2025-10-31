import { Main } from "@/components/layout/main"
import { PageHeader } from "@/components/ui/page-header"
import OpportunitiesTable from "./components/OpportunitiesTable"

const OpportunitiesList = () => {
    return (
        <>
            <PageHeader>Opportunity</PageHeader>
            <Main className='pl-2 pr-2 lg:pl-0 lg:pr-1 h-auto bg-white pt-0'>
                <OpportunitiesTable />
            </Main>
        </>
    )
}

export default OpportunitiesList