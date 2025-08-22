import { Main } from "@/components/layout/main"
import { PageHeader } from "@/components/ui/page-header"
import OpportunitiesTable from "./components/OpportunitiesTable"

const OpportunitiesList = () => {
    return (
        <>
            <PageHeader>Opportunities</PageHeader>
            <Main className='pt-3 pl-3 h-screen bg-[#F6F8FA]'>
                <OpportunitiesTable />
            </Main>
        </>
    )
}

export default OpportunitiesList