import { useCommunity } from '../context/community-context'
import CommunityListHeader from './list-header'
import CommunityListTable from './list-table'
import { useTranslation } from 'react-i18next'
import Pagination from '@/components/pagination/pagination'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'


// Skeleton Loader
const TableSkeleton: React.FC = () => (
  <Card className="w-full rounded-xl bg-white shadow-sm">
    <CardContent className="p-0">
      <div className="flex items-center justify-between border-b p-4">
        <Skeleton className="h-8 w-40" />
        <div className="flex gap-2">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-8 w-24" />
        </div>
      </div>

      <div className="grid grid-cols-7 gap-4 border-b px-6 py-3">
        {[...Array(7)].map((_, i) => (
          <Skeleton key={i} className="h-4 w-20" />
        ))}
      </div>

      <div className="divide-y">
        {[...Array(6)].map((_, row) => (
          <div key={row} className="grid grid-cols-7 gap-4 px-6 py-4">
            {[...Array(7)].map((_, col) => (
              <Skeleton key={col} className="h-4 w-24" />
            ))}
          </div>
        ))}
      </div>
    </CardContent>
  </Card>
);


export default function CommunityList() {
  const { t } = useTranslation()

  const {
    communities,
    loadingCommunities,
    setPage,
    searchQuery,
    agent,
    statusAI,
    setSearchQuery,
    setStatusAI,
    setAgent,
  } = useCommunity()


  if (loadingCommunities) {
    return <TableSkeleton />
  }

  const NoRecordFound = () => (
    <Card>
        <p className="text-center text-gray-500 py-6">  {t('community.noCommunitiesFound')}</p>
    </Card>
  )


  return (
    <>
      <Card className="w-full rounded-xl bg-white py-0 pt-1 shadow-sm'">
        <CardContent className="p-0">
          <CommunityListHeader
            search={searchQuery}
            setSearch={setSearchQuery}
            agent={agent}
            statusAI={statusAI}
            setPage={setPage}
            setStatusAI={setStatusAI}
            setAgent={setAgent}

          />

          {!communities || communities?.data?.length === 0 ? (
            <NoRecordFound />
          ) : (
            <CommunityListTable
              communities={
                communities?.data?.map((el) => ({
                  id: el.id,
                  name: el.name ?? '',
                  phone: el.phone ?? '',
                  price: el.starting_price ?? '',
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
          lastSize={communities?.meta.last_page ?? 1}
          onPageChange={setPage}
        />
      )}
    </>
  )
}
