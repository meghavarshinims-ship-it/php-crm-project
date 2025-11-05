import { Main } from "@/components/layout/main"
import { PageHeader } from "@/components/ui/page-header"
import OpportunityConversionTable from "./components/opportunityConversionTable"

export default function LeadConversion() {
    return (
        <>
            <PageHeader>Contact to Opportunity Conversion Report</PageHeader>
            <Main className='pt-2 px-4 h-screen bg-white'>
                <OpportunityConversionTable />
            </Main>
        </>
    )
}