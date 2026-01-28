import { PageHeader } from "@/components/ui/page-header"
import { Main } from "@/components/layout/main"
import CompanyListView from "./CompanyListView"
import { useTranslation } from "react-i18next"

export default function CompanyList() {
  const { t } = useTranslation()
  return (
    <>
      <PageHeader className="border-b">{t("company.title", { defaultValue: "Companies" })}</PageHeader>
      <Main className='px-4 bg-white pt-0'>
        <div className='px-2 md:px-2 pr-4 lg:pr-0 lg:px-4 pb-0 block sm:hidden'>
            <h1 className="text-lg md:text-lg lg:text-xl font-bold ">{t("company.title", { defaultValue: "Companies" })} </h1>
        </div>
        <div className='flex-1 pl-2 pr-0 lg:pl-0 lg:pr-1 lg:flex-row lg:space-y-0 lg:space-x-12'>
          <CompanyListView />
        </div>
      </Main>
    </>

  )
}