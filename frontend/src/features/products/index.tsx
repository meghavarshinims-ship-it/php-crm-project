import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import ProductTable from './components/ProductTable'
import { useTranslation } from 'react-i18next'

export default function Products() {
  const { t } = useTranslation()

  return (
    <>
      <PageHeader>{t("product_list.product_header")}</PageHeader>

      <Main className="pt-3 pl-2 pr-1 lg:pl-0 lg:pr-2 bg-white">
        <ProductTable />
      </Main>
    </>
  )
}
