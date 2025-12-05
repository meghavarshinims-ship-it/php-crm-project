import { Main } from "@/components/layout/main"
import { PageHeader } from "@/components/ui/page-header"
import LostDealsTable from "./components/lostDealsTable"
import { useTranslation } from "react-i18next"


export default function LostDealsReport() {
     const { t } = useTranslation();
    return (
        <>
            <PageHeader>{t("report.header_lost_deals_report")} </PageHeader>
            <Main className='pt-2 px-4 h-screen bg-white'>
                <LostDealsTable />
            </Main>
        </>
    )
}