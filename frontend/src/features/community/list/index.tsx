import { Loader2 } from 'lucide-react'
import { useCommunity } from '../context/community-context'
import CommunityListHeader from './list-header'
import CommunityListTable from './list-table'
import Pagination from '@/components/pagination/pagination'

export default function CommunityList() {
  const {
    communities,
    loadingCommunities,
    setPage,
    searchQuery,
    setSearchQuery,
    status,
    setStatus,
  } = useCommunity()


  

  if (loadingCommunities) {
    return (
      <div className='flex h-60 w-full items-center justify-center'>
        <Loader2 className='h-6 w-6 animate-spin' />
      </div>
    )
  }

  const NoRecordFound = () => (
    <div className='flex h-60 w-full items-center justify-center text-gray-500'>
      No communities found.
    </div>
  )

  return (
    <div className='flex flex-col gap-5 rounded-lg border border-gray-200 bg-white px-4 py-2'>
      <CommunityListHeader
        search={searchQuery}
        setSearch={setSearchQuery}
        setStatus={setStatus}
        status={status}
        setPage={setPage}
      />
      {!communities || communities?.data?.length === 0 ? (
        <NoRecordFound />
      ) : (
        <>
          <CommunityListTable
            communities={
              communities?.data?.map((el) => ({
                id: el.id,
                name: el.name ?? 'N/A',
                code: el.code ?? 'N/A',
                region: el.region ?? 'N/A',
                price: el.starting_price ?? 'N/A',
                status: el.status?.status ?? 'N/A',
              })) ?? []
            }
          />
          <Pagination
            page={communities?.meta?.current_page}
            total={communities?.meta?.total}
            pageSize={communities?.meta?.per_page}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  )
}
