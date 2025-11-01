import { Main } from "@/components/layout/main"
import { PageHeader } from "@/components/ui/page-header"
import SalesMonthTable from "./components/SalesMonthTable"

export default function LeadConversion() {
    return (
        <>
            <PageHeader>Sales By Month Report</PageHeader>
            <Main className='pt-3 pl-2 pr-1 lg:pl-0 lg:pr-2 h-screen bg-white'>
                <SalesMonthTable />
            </Main>
        </>
    )
}