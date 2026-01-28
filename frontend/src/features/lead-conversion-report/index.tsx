import { Main } from "@/components/layout/main"
import { PageHeader } from "@/components/ui/page-header"
import LeadConversionTable from "./components/LeadConversionTable"
import { useTranslation } from "react-i18next"



export default function LeadConversion() {
              const { t } = useTranslation();
    
    return (
        <>
            <PageHeader className="border-b">{t("report.lead_conversion_header")}</PageHeader>
            <Main className='pt-3 px-4 h-screen bg-white'>
                <div className='px-0 pb-4 block sm:hidden'>
                    <h1 className="text-lg md:text-lg lg:text-xl font-bold">{t("report.lead_conversion_header")} </h1>
                </div>
                <LeadConversionTable />
            </Main>
        </>
    )
}