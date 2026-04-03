import { PageHeader } from "@/components/ui/page-header"
import { Main } from "@/components/layout/main"
import ReportSchedulesList from "./components/ReportSchedulesList"
import { useTranslation } from "react-i18next"

export default function ReportSchedules() {
  const { t } = useTranslation();
  
  return (
    <>
      <PageHeader className="border-b">{t("report_schedule.title", "Report Schedule")}</PageHeader>
      <Main className="bg-white pl-3 pt-3 flex flex-col h-full">
        <div className='flex-1 pl-2 pr-1 lg:pl-0 lg:pr-1 lg:flex-row lg:space-y-0 lg:space-x-12 h-full'>
          <ReportSchedulesList />
        </div>
      </Main>
    </>
  )
}
