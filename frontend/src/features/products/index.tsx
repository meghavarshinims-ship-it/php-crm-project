import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import ProductTable from './components/ProductTable'
import { useTranslation } from 'react-i18next'

export default function Products() {
  const { t } = useTranslation()

  return (
    <>
      <PageHeader className='border-b'>{t("product_list.product_header")}</PageHeader>

      <Main className="pt-3 pl-2 pr-1 lg:pl-0 lg:pr-2 bg-white">
        <div className='pl-2 pb-4 block sm:hidden'>
            <h1 className="text-lg md:text-lg lg:text-xl font-bold">{t("product_list.product_header")} </h1>
        </div>
        <ProductTable />
      </Main>
    </>
  )
}
