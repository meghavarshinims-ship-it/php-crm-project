import { Main } from "@/components/layout/main"
import { PageHeader } from "@/components/ui/page-header"
import OpportunitiesTable from "./components/OpportunitiesTable"

const OpportunitiesList = () => {
    return (
        <>
            <PageHeader>Opportunities</PageHeader>
            <Main className='pt-3  pl-2 pr-2 lg:pl-0 lg:pr-1 h-screen bg-white'>
                <OpportunitiesTable />
            </Main>
        </>
    )
}

export default OpportunitiesList