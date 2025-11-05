import { Main } from "@/components/layout/main"
import { PageHeader } from "@/components/ui/page-header"
import LostDealsTable from "./components/lostDealsTable"

export default function LostDealsReport() {
    return (
        <>
            <PageHeader>Lost Deals Report</PageHeader>
            <Main className='pt-2 px-4 h-screen bg-white'>
                <LostDealsTable />
            </Main>
        </>
    )
}