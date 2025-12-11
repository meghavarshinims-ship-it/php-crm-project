import { Main } from "@/components/layout/main"
import { PageHeader } from "@/components/ui/page-header"
import OpportunityConversionTable from "./components/opportunityConversionTable"
import { useTranslation } from "react-i18next";


export default function LeadConversion() {
                const { t } = useTranslation();

    return (
        <>
            <PageHeader>{t("report.header_contact_opportunity")}</PageHeader>
            <Main className='pt-2 px-4 h-screen bg-white'>
                <OpportunityConversionTable />
            </Main>
        </>
    )
}