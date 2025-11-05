import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import ResellerListView from './ResellerListView'
import { useParams } from '@tanstack/react-router'

export default function ResellerList() {
  const {identifier } = useParams({ strict: false })
  return (
    <>
      <PageHeader  backTo={`/${identifier}/reseller`}>Resellers</PageHeader>
      <Main className='px-4'>
        <div className='flex-1 pl-2 pr-0 lg:pl-0 lg:pr-1 lg:flex-row lg:space-y-0 lg:space-x-12'>
          <ResellerListView />
        </div>
      </Main>
    </>
  )
}
