import { Main } from "@/components/layout/main"
import { PageHeader } from "@/components/ui/page-header"
import LeadConversionTable from "./components/LeadConversionTable"

export default function LeadConversion() {
    return (
        <>
            <PageHeader>Lead Conversion Report</PageHeader>
            <Main className='pt-2 px-4 h-screen bg-white'>
                <LeadConversionTable />
            </Main>
        </>
    )
}