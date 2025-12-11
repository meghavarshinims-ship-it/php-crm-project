import { Main } from "@/components/layout/main"
import { PageHeader } from "@/components/ui/page-header"
import OpportunitiesTable from "./components/OpportunitiesTable"
import { useRouterState } from "@tanstack/react-router"

const OpportunitiesList = () => {
    const { location } = useRouterState()
    const shouldAddZIndex = location.pathname.includes("opportunities/add/opportunity")
    return (
        <>
            <PageHeader>Opportunity</PageHeader>
            <Main className={`pl-2 pr-2 lg:pl-0 lg:pr-1 h-auto bg-white pt-0 ${ shouldAddZIndex ? "z-[51]" : "" }`}>
                <OpportunitiesTable />
            </Main>
        </>
    )
}

export default OpportunitiesList