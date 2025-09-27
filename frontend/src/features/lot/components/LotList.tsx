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
import { getLotColumns, LotRecord } from './LotColumns';
import LotTableToolbar from './LotTableToolbar';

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

// Sample Lot Data
const staticLotData: LotRecord[] = [
  { id: 1, lotNo: 'L001', phaseType: 'Phase 1', buyerName: 'John Doe', price: '$150,000', sqft: '2000', lotStatus: 'Unsold' },
  { id: 2, lotNo: 'L002', phaseType: 'Phase 1', buyerName: 'Jane Smith', price: '$180,000', sqft: '2200', lotStatus: 'Sold' },
  { id: 3, lotNo: 'L003', phaseType: 'Phase 2', buyerName: 'Michael Johnson', price: '$200,000', sqft: '2500', lotStatus: 'Unsold' },
];

const LotList: React.FC = () => {
  const [lotData, setLotData] = useState<LotRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLotData(staticLotData);
      setLoading(false);
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  // Columns
  const lotColumns = getLotColumns();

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
     <LotTableToolbar/>
      <h3 className='mt-0 mb-3 text-[16px] font-bold'>Uploaded File</h3>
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
