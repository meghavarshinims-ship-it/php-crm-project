import { getCommunityColumns } from './columns'
import { Card, CardContent } from '@/components/ui/card'
import { CommonTable } from '@/components/common-table/CommonTable';
import { useTranslation } from 'react-i18next';

export type Community = {
  id: string | number
  name: string
  price: string
  status_c: number
  city: string
  salesAgent: string
  phone:string
}

type TableProps = {
  communities: Community[]
  setPage?: (page: number) => void
}


export default function CommunityListTable({
  communities,
  setPage,
}: TableProps) {
  const { t } = useTranslation()
  const comunityColumns = getCommunityColumns({setPage});

  return (
    <>
      <Card className="w-full rounded-none shadow-none border-none bg-white py-0">
          <CardContent className="p-0">
              <CommonTable 
                columns={comunityColumns} 
                data={communities} 
                disableRowClick 
                emptyState={
                  <p className="py-6 text-center text-gray-500 text-[16px]">{t('community.noCommunitiesFound')}</p>
                }
              />
          </CardContent>
      </Card>
    </>
  )
}

