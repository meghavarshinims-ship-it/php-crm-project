import { useState,useEffect } from 'react'

import { CommonTable } from '@/components/common-table/CommonTable'
import { Card, CardContent } from '@/components/ui/card'
import TableToolbar from './ModelHomesTable/TableToolbar'
import { getModelHomes } from '@/api/modelHomes'
import { Skeleton } from "@/components/ui/skeleton"
import Pagination from '@/components/pagination/pagination'
import { ColumnDef } from '@tanstack/react-table'

export interface HomeModel {
    id: string
    modelName: string
    community: string
    homeDesign: string
    status: string
}

export interface DataTableProps {
    columns: ColumnDef<HomeModel, any>[],
    
    data: HomeModel[]
     addOption: number | undefined
}

interface Meta {
  current_page: number;
  total: number | null;
  per_page: number | null;
  last_page: number;
}




export function HomesTableSkeleton() {
    return (
        <Card className="w-full rounded-xl shadow-sm bg-white">
            <CardContent className="p-6 space-y-4">
                {/* Table header skeleton */}
                <div className="flex justify-between mb-4">
                    <Skeleton className="h-6 w-32" />
                    <Skeleton className="h-6 w-24" />
                </div>

                {/* Table rows skeleton */}
                <div className="space-y-3">
                    {[...Array(5)].map((_, i) => (
                        <div
                            key={i}
                            className="grid grid-cols-5 gap-4 items-center"
                        >
                            <Skeleton className="h-5 w-20" /> {/* id */}
                            <Skeleton className="h-5 w-28" /> {/* modelName */}
                            <Skeleton className="h-5 w-28" /> {/* community */}
                            <Skeleton className="h-5 w-24" /> {/* homeDesign */}
                            <Skeleton className="h-5 w-20" /> {/* status */}
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    )
}


export function ModelHomesTable({ columns,addOption  }: DataTableProps) {

    const [homeData, setHomeData] = useState<HomeModel[]>([]);
    //const [loading, setLoading] = useState(true);
    
    const [meta, setMeta] = useState<Meta | null>(null);
    const [page, setPage] = useState<number>(1);

    const [filters, setFilters] = useState({
        status: '',
        search: '',
        community_id:'',
        design_id:'',
      });

    const fetchModelHomes = async () => {
      try {
        const {data,meta } = await getModelHomes(filters);
 
        const formattedData: HomeModel[] = data.map((item: any) => ({
          id: item.id,
        modelName: item.name,
        community: item.community?.name,
        homeDesign: item.homeDesign?.name,
        status: item.status == 1 ? "Active" :"Inactive",
        }));
    
        setMeta(meta)
        setHomeData(formattedData); 
      //  setLoading(false);
    
      } catch (error) {
        console.error('Failed to fetch lots', error);
       // setLoading(false);
      }
    };
    
    
      useEffect(() => {
        fetchModelHomes()
      }, [page,addOption,filters]);


    return (
        <>
            <Card className="w-full rounded-xl shadow-sm py-[-1px]">
                <CardContent className="p-0">
                    <TableToolbar setFilters={setFilters} filters={filters} />
                    {homeData.length === 0 ? (
                        <Card className="flex flex-col items-center justify-center py-4">
                            <p className='py-6 text-center text-gray-500'>
                                No data found.
                            </p>
                        </Card>
                    )
                        : <CommonTable<HomeModel> columns={columns} data={homeData} />}
                </CardContent>
            </Card>

             {meta && homeData.length > 0 && (
                    <Pagination
                page={page}
                total={meta.total ?? 0}     
                pageSize={meta.per_page ?? 10} 
                onPageChange={setPage}
              />
            )}
            
        </>
    )
}
