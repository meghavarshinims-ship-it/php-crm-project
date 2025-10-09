import { Loader2 } from 'lucide-react'
import { useCommunity } from '../context/community-context'
import CommunityListHeader from './list-header'
import CommunityListTable from './list-table'
import Pagination from '@/components/pagination/pagination'
import { Card, CardContent } from '@/components/ui/card'


export default function CommunityList() {
  const {
    communities,
    loadingCommunities,
    setPage,
    searchQuery,
    setSearchQuery,
    status,
    setStatus,
    setStatusAI,
    setAgent,
    setRegion
  } = useCommunity()

  if (loadingCommunities) {
    return (
      <div className="flex h-60 w-full items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    )
  }

  const NoRecordFound = () => (
    <Card>
        <p className="text-center text-gray-500 py-6">  No communities found.</p>
    </Card>
  )


  return (
    <>
      <Card className="w-full rounded-xl bg-white py-0 pt-1 shadow-sm'">
        <CardContent className="p-0">
          <CommunityListHeader
            search={searchQuery}
            setSearch={setSearchQuery}
            setStatus={setStatus}
            status={status}
            setPage={setPage}
            setStatusAI={setStatusAI}
            setAgent={setAgent}
            setRegion={setRegion}
          />

          {!communities || communities?.data?.length === 0 ? (
            <NoRecordFound />
          ) : (
            <CommunityListTable
              communities={
                communities?.data?.map((el) => ({
                  id: el.id,
                  name: el.name ?? '',
                  region: el.region ?? '',
                  price: el.starting_price ?? '',
                  status: el.status?.status ?? '',
                  status_c: el.status_c ?? '',
                  city: el.city?.name ?? '',
                   salesAgent: el.salesAgent
                  ? `${el.salesAgent.first_name ?? ''} ${el.salesAgent.last_name ?? ''}`.trim()
                  : '',
                })) ?? []
              }
               setPage={setPage}
            />
          )}
        </CardContent>
      </Card>

      {communities && communities?.data?.length > 0 && (
        <Pagination
          page={communities?.meta?.current_page}
          total={communities?.meta?.total}
          pageSize={communities?.meta?.per_page}
          onPageChange={setPage}
        />
      )}
    </>
  )
}
