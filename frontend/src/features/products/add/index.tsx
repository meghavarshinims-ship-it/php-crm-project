import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import CreateProduct from './CreateProduct'
import { useTranslation } from "react-i18next"


export default function AddProduct() {
      const { t } = useTranslation(); 

  return (
    <>
      <PageHeader>{t("product_list.product_header")}</PageHeader>
     
      <Main className="pt-3 pl-2 pr-1 lg:pl-0 lg:pr-2 bg-white">
        <CreateProduct />
      </Main>
    </>
  )
}

