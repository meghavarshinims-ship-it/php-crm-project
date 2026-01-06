import React, { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { CommonTable } from '@/components/common-table/CommonTable';
import { useTranslation } from 'react-i18next'
import { getLotColumns } from './LotColumns';
import LotTableToolbar from './LotTableToolbar';
import { getLots,getHomeDesign } from '@/api/lot';
import { formatFloatValue } from '@/utils/numberFormat';
import Pagination from '../../../../components/pagination/pagination';
import { useParams } from '@tanstack/react-router';
import { OptionHomeDesign } from '../../types';

// Skeleton Loader
const LotTableSkeleton: React.FC = () => (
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


interface LotRecord {
  id: number;
  lotNo: string;
  homeDesign: string;
  SalesAgent: string;
  price: string;
  sqft: string;
  lotStatus?: string | number;
}

interface Meta {
  current_page: number;
  total: number | null;
  per_page: number | null;
  last_page: number;
}

const LotList: React.FC = () => {
  const { t, i18n } = useTranslation()

  const { id } = useParams({
      from: '/$identifier/_authenticated/community/$id/',
    })
    const communityId = Number(id)


  const [lotData, setLotData] = useState<LotRecord[]>([]);
  const [loading, setLoading] = useState(true);
   const [addOption, setAddOption] = useState<number | undefined>(undefined);

  const [meta, setMeta] = useState<Meta | null>(null);
  const [page, setPage] = useState<number>(1);

  const [filters, setFilters] = useState({
    status: '',
    buyerName: '',
    agent:'',
    homeType:''
  });


  const [homeDesigns, setHomeDesigns] = useState<OptionHomeDesign[]>([])

    const fetchHomeDesign = async () => {
            try {
              const data = await getHomeDesign()
             const formattedOptions = [
                { name: t('community.lot.selectHomeDesign'), id: null },
                ...data.map((item: any) => ({
                  id: item.id,
                  name: item.name,
                })),
              ];

              setHomeDesigns(formattedOptions)
            
            } catch (error) {
              console.log(error)
            }
          }
  
            useEffect(() => {
  
              fetchHomeDesign()
            }, [])




const fetchLots = async () => {
  try {
    const {data,meta} = await getLots(filters,page,communityId, i18n.language);

    const formattedData: LotRecord[] = data.map((item: any) => ({
      id: item.id,
      lotNo: item.lot_number,
      homeDesign: item.home_design?.name ?? '',
      salesAgent: item.sales_agent  
        ? `${item.sales_agent.first_name ?? ''} ${item.sales_agent.last_name ?? ''}`.trim()
        : '',
        price: item.base_price !== null && item.base_price !== undefined
      ? new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: "USD",
          minimumFractionDigits: 2,
        }).format(item.base_price)
      : "",

      sqft: formatFloatValue(item.lot_size),
      lotStatus: item.lot_status?.name,
    }));

    setMeta(meta)
    setLotData(formattedData); 
    setLoading(false);

  } catch (error) {
    console.error('Failed to fetch lots', error);
    setLoading(false);
  }
};


  useEffect(() => {
    fetchLots()
  }, [addOption,filters,page, i18n.language]);



  // Columns
  const lotColumns = getLotColumns({setPage});


  if (loading) return <LotTableSkeleton />;

  return (
    <div className='bg-white py-4 px-0'> 
     <LotTableToolbar homeDesigns={homeDesigns} setAddOption={setAddOption} setPage={setPage} filters={filters} setFilters={setFilters} />
      <h3 className='mt-0  text-[16px] font-bold'>{t('community.lot.lots')}</h3>
      <Card className="w-full rounded-none shadow-none border-none bg-white py-0">
        <CardContent className="p-0">
          {lotData.length === 0 ? (
            <div className="mx-0 my-3 flex h-[120px] items-center justify-center rounded-lg border border-gray-300">
              <p className="py-6 text-center text-gray-500">{t('common.noDataFound')}</p>
            </div>
            
          ) : (
            <CommonTable columns={lotColumns} data={lotData} disableRowClick />
          )}
        </CardContent>
      </Card>

      {meta && lotData.length > 0 && (
        <Pagination
        page={page}
        total={meta.total ?? 0}     
        pageSize={meta.per_page ?? 10} 
        lastSize={meta.last_page ?? 1}
        onPageChange={setPage}
      />
      )}
    </div>
  );
};

export default LotList;
