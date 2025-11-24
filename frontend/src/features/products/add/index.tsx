import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import CreateProduct from './CreateProduct'

export default function AddProduct() {
  return (
    <>
      <PageHeader>Product Hub</PageHeader>
      <Main className="pt-3 pl-2 pr-1 lg:pl-0 lg:pr-2 bg-white">
        <CreateProduct />
      </Main>
    </>
  )
}

