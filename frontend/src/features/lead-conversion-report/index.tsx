import { Main } from "@/components/layout/main"
import { PageHeader } from "@/components/ui/page-header"
import LeadConversionTable from "./components/LeadConversionTable"
import { useTranslation } from "react-i18next"



export default function LeadConversion() {
              const { t } = useTranslation();
    
    return (
        <>
            <PageHeader>{t("report.lead_conversion_header")}</PageHeader>
            <Main className='pt-2 px-4 h-screen bg-white'>
                <LeadConversionTable />
            </Main>
        </>
    )
}