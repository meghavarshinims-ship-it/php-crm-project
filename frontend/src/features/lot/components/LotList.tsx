import React, { useEffect, useState } from 'react';
import {
  ColumnDef,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { CommonTable, CustomFooter } from '@/components/common-table/CommonTable';
import { DataTableNewPagination } from '@/components/common-table/pagination/DataTableNewPagination';
import { getLotColumns } from './LotColumns';
import LotTableToolbar from './LotTableToolbar';
import { getLots } from '@/api/lot';
import { formatFloatValue } from '@/utils/numberFormat';
                       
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
  phaseType: string;
  buyerName: string;
  price: string;
  sqft: string;
  lotStatus?: string | number;
}



const LotList: React.FC = () => {
  const [lotData, setLotData] = useState<LotRecord[]>([]);
  const [loading, setLoading] = useState(true);
   const [addOption, setAddOption] = useState<number | undefined>(undefined);

   

  const [filters, setFilters] = useState({
    status: '',
    buyerName: '',
  });


    const handleApplyFilter = (newFilters: { status: string; buyerName: string }) => {
    setFilters(newFilters);
   
  };


const fetchLots = async () => {
  try {
    const data = await getLots(filters);

    const formattedData: LotRecord[] = data.map((item: any) => ({
      id: item.id,
      lotNo: item.lot_number,
      phaseType: item.phase,
      buyerName: item.buyer_name || '', // fallback
      price: item.base_price ? '$' + formatFloatValue(item.base_price) : '',
      sqft: formatFloatValue(item.lot_size),
      lotStatus: item.lot_status?.name,
    }));

    setLotData(formattedData); 
    setLoading(false);

  } catch (error) {
    console.error('Failed to fetch lots', error);
    setLoading(false);
  }
};


  useEffect(() => {
    fetchLots()
  }, [addOption,filters]);



  // Columns
  const lotColumns = getLotColumns({setAddOption});

  const table = useReactTable({
    data: lotData,
    columns: lotColumns as ColumnDef<LotRecord, any>[],
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  if (loading) return <LotTableSkeleton />;

  return (
    <> 
     <LotTableToolbar setAddOption={setAddOption}  onApplyFilter={handleApplyFilter} />
      <h3 className='mt-0 mb-3 text-[16px] font-bold'>Lots</h3>
      <Card className="w-full rounded-xl bg-white shadow-sm py-0">
        <CardContent className="p-0">
          {lotData.length === 0 ? (
            <p className="py-6 text-center text-gray-500">No data found</p>
          ) : (
            <CommonTable columns={lotColumns} data={lotData} disableRowClick />
          )}
        </CardContent>
      </Card>

      {lotData.length > 0 && (
        <DataTableNewPagination table={table} moduleName="lots">
          <CustomFooter />
        </DataTableNewPagination>
      )}
    </>
  );
};

export default LotList;
