import { Main } from "@/components/layout/main"
import { PageHeader } from "@/components/ui/page-header"
import LostDealsTable from "./components/lostDealsTable"

export default function LostDealsReport() {
    return (
        <>
            <PageHeader>Lost Deals Report</PageHeader>
            <Main className='pt-3 pl-2 pr-1 lg:pl-0 lg:pr-2 h-screen bg-white'>
                <LostDealsTable />
            </Main>
        </>
    )
}