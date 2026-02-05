import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import ResellerListView from './ResellerListView'
import { useTranslation } from "react-i18next"

export default function ResellerList() {
  const { t } = useTranslation()
  return (
    <>
      <PageHeader className='border-b'>{t("reseller.title", { defaultValue: "Resellers" })}</PageHeader>
      <Main className='px-4 bg-white pt-0'>
        <div className='px-0 pr-4 pb-0 block sm:hidden'>
            <h1 className="text-lg md:text-lg lg:text-xl font-bold ">{t("reseller.title", { defaultValue: "Resellers" })} </h1>
        </div>
        <div className='flex-1 pl-0 pr-0 lg:pl-0 lg:pr-1 lg:flex-row lg:space-y-0 lg:space-x-12'>
          <ResellerListView />
        </div>
      </Main>
    </>
  )
}
