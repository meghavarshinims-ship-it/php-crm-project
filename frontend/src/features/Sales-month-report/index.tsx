import { Main } from "@/components/layout/main"
import { PageHeader } from "@/components/ui/page-header"
import SalesMonthTable from "./components/SalesMonthTable"
import { useTranslation } from "react-i18next"


export default function LeadConversion() {
                const { t } = useTranslation();
    
    return (
        <>
            <PageHeader>{t("report.sales_by_month_report")}</PageHeader>
            <Main className='pt-2 px-4 h-screen bg-white'>
                <SalesMonthTable />
            </Main>
        </>
    )
}