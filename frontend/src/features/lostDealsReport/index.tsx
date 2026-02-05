import { Main } from "@/components/layout/main"
import { PageHeader } from "@/components/ui/page-header"
import LostDealsTable from "./components/lostDealsTable"
import { useTranslation } from "react-i18next"


export default function LostDealsReport() {
     const { t } = useTranslation();
    return (
        <>
            <PageHeader className="border-b">{t("report.header_lost_deals_report")} </PageHeader>
            <Main className='pt-3 px-4 h-screen bg-white'>
                <div className='px-0 pb-4 block sm:hidden'>
                    <h1 className="text-lg md:text-lg lg:text-xl font-bold">{t("report.header_lost_deals_report")} </h1>
                </div>
                <LostDealsTable />
            </Main>
        </>
    )
}