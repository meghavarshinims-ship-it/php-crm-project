import { Main } from "@/components/layout/main"
import { PageHeader } from "@/components/ui/page-header"
import SalesMonthTable from "./components/SalesMonthTable"

export default function LeadConversion() {
    return (
        <>
            <PageHeader>Sales By Month Report</PageHeader>
            <Main className='pt-2 px-4 h-screen bg-white'>
                <SalesMonthTable />
            </Main>
        </>
    )
}