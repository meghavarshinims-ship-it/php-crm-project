import { Card, CardContent } from '@/components/ui/card'
import { CommonTable } from '@/components/common-table/CommonTable'
import { Opportunity, Pipeline } from '@/types/opportunities'
import TableToolbar from './TableToolbar'
import { getPipelineColumns } from '@/components/common-table/columns/opportunitiesColumns'
import { useEffect, useState } from 'react'
import { useOpportunitiesStore } from '@/stores/opportunitiesStore'
import { getCurrentEmployee, getOpportunity, getOpportunityByPage, getOpportunityMetaData, getPipelineByPage, getPipelineMetaData, getPipelines } from '@/api/Opportunity'
// import { toast } from '@/lib/toast-utils'
import { getOpportunitiesColumnsFromConfig } from './ManageFieldsPanel'
import { DataTableNewPagination, MetaShape } from '@/components/common-table/pagination/DataTableNewPagination'
import { getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from '@tanstack/react-table'
import { EmptyCardState } from '@/features/contacts/components/EmptyCard/EmptyState'
import showEmptyIconPipeline from "@/assets/Opportunity/tableListEmptyPipeline.svg"
import { useQueryClient } from '@tanstack/react-query';

export function ListViewSkeleton() {
    return (
        <div className="space-y-4 animate-pulse">
            {/* Toolbar */}
            <div className="flex justify-between items-center">
                <div className="h-6 w-40 bg-gray-200 rounded" />
                <div className="h-6 w-20 bg-gray-200 rounded" />
            </div>

            {/* Table */}
            <div className="border rounded-lg overflow-hidden">
                {/* Table Header */}
                <div className="flex justify-between bg-gray-50 p-3">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <div
                            key={i}
                            className="h-4 w-24 bg-gray-200 rounded"
                        />
                    ))}
                </div>

                {/* Table Rows */}
                {Array.from({ length: 6 }).map((_, rowIdx) => (
                    <div
                        key={rowIdx}
                        className="flex justify-between items-center p-3 border-t"
                    >
                        {Array.from({ length: 4 }).map((_, colIdx) => (
                            <div
                                key={colIdx}
                                className="h-4 w-24 bg-gray-200 rounded"
                            />
                        ))}
                    </div>
                ))}
            </div>

            {/* Pagination */}
            <div className="flex justify-between items-center mt-3">
                <div className="h-4 w-32 bg-gray-200 rounded" />
                <div className="flex gap-2">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <div
                            key={i}
                            className="h-8 w-8 bg-gray-200 rounded-md"
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}

function filterFields(data: any) {
    const excludeKeys = [
        "last_stage_change_date",
        "last_status_change_date",
        "created_on",
        "updated_on",
    ];

    return data.filter((item: any) => !excludeKeys.includes(item.field));
}

export const ListView = ({ tabsValue, setViewValue }: any) => {
    const [selectedRows, setSelectedRows] = useState<Record<number, boolean>>({})
    const opportunitiesData = useOpportunitiesStore((state) => state.opportunities)
    const setOpportunities = useOpportunitiesStore((state) => state.setOpportunities)
    const reorderedOpportunitiesTableHeaders = useOpportunitiesStore((state) => state.reorderedOpportunitiesTableHeaders)
    const setReorderedOpportunitiesTableHeaders = useOpportunitiesStore((state) => state.setReorderedOpportunitiesTableHeaders)
    const setPipelineData = useOpportunitiesStore((state) => state.setPipelineData)
    const pipelineData = useOpportunitiesStore((state) => state.pipelineData)
    const selectedPipeline = useOpportunitiesStore((state) => state.selectedPipeline)
    const allSelected = (tabsValue === "opportunities" ? opportunitiesData : pipelineData).every((d: any) => selectedRows[d.id])
    const searchedValue = useOpportunitiesStore((state) => state.searchedValue)
    const [loading, setLoading] = useState(true);
    const [reloadFlag, setReloadFlag] = useState(0);
    const [page, setPage] = useState(1);
    const [metaData, setMetaData] = useState<{
        meta: any;
        links: any;
    } | null>(null);
    const queryClient = useQueryClient();
    const toggleSelectAll = () => {
        const newState = allSelected
            ? {}
            : Object.fromEntries((tabsValue === "opportunities" ? opportunitiesData : pipelineData).map((d: any) => [d.id, true])) as Record<number, boolean>
        setSelectedRows(newState)
    }

    const refreshData = () => setReloadFlag((prev) => prev + 1);
    const toggleRow = (e: React.MouseEvent, row: Opportunity | Pipeline) => {
        // Prevent the click from bubbling to parent elements
        e.stopPropagation();
        setSelectedRows((prev) => {
            const newRows = { ...prev };
            if (newRows[row.id]) {
                delete newRows[row.id];
            } else {
                newRows[row.id] = true;
            }
            return newRows;
        });

    };

    const fetchOpportunities = async () => {
        setLoading(true);
        // let req: any = selectedPipeline === 0 ? {} : { pipline_id: selectedPipeline };
        // req = Object.keys(req).length === 0 && (searchedValue.hasOwnProperty("name") || searchedValue.hasOwnProperty("opportunity_name")) ? searchedValue : req
        let req: any = {};
        if (selectedPipeline !== 0 && !searchedValue.hasOwnProperty("name") && !searchedValue.hasOwnProperty("opportunity_name")) {
            req = { pipline_id: selectedPipeline };
        } else if (searchedValue.hasOwnProperty("name") || searchedValue.hasOwnProperty("opportunity_name")) {
            req = searchedValue;
        }

        try {
            if (searchedValue.hasOwnProperty("name") || tabsValue !== "opportunities") {
                const response = await getPipelines(req);
                setPipelineData(response);
                // toast.success('Pipelines fetched successfully!', { duration: 3000 })
            } else {
                const response = await getOpportunity(req);
                setOpportunities(response);
                // toast.success('Opportunities fetched successfully!', { duration: 3000 })
            }
        } catch (error) {
            console.error('Failed to fetch opportunities:', error);
        } finally {
            setLoading(false);
        }
    };
    const fetchCurrentEmployeeDetails = async () => {
        try {
            setLoading(true);
            const rawUserData = localStorage.getItem('user_data');
            const userData = rawUserData ? JSON.parse(rawUserData) : { id: 0 };
            const response = await getCurrentEmployee(userData.id);
            const formattedArray = filterFields(response?.opportunity_listing_settings?.listing)
            setReorderedOpportunitiesTableHeaders(formattedArray)
        } catch (error) {

        } finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        fetchOpportunities();
    }, [searchedValue, selectedPipeline, reloadFlag])


    useEffect(() => {
        fetchOpportunities();
        fetchCurrentEmployeeDetails();
    }, [])


    const opportunitiesColumns = getOpportunitiesColumnsFromConfig({ selectedRows, toggleRow, allSelected, toggleSelectAll }, reorderedOpportunitiesTableHeaders)
    const pipelineColumns = getPipelineColumns({ selectedRows, toggleRow, allSelected, toggleSelectAll, refreshData })
    const oppTable = useReactTable({
        data: opportunitiesData,
        columns: opportunitiesColumns,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
    })
    const pipTable = useReactTable({
        data: pipelineData,
        columns: pipelineColumns,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
    })

    if (loading) {
        return (
            <ListViewSkeleton />
        )
    }
    const pipFilters = {
        search: searchedValue,
        selectedPipeline: selectedPipeline !== 0 ? selectedPipeline : undefined,
    };
    const oppFilters = {
        search: searchedValue,
        selectedPipeline: selectedPipeline !== 0 ? selectedPipeline : undefined,
    };
    return (
        <div className='relative pl-3 pr-3'>
            {tabsValue === "opportunities" ?
                (<>
                    <Card className="w-full rounded-none shadow-none border-none py-[-1px]">
                        <CardContent className="p-0">
                            <TableToolbar selectedRowsData={selectedRows} type="opportunity" setViewValue={setViewValue} />
                            {opportunitiesData.length === 0 ? <div className="text-center text-muted-foreground h-[150px] flex items-center justify-center">
                                <p className="text-sm mt-2">No opportunities found.</p>
                            </div> : <CommonTable<Opportunity> columns={opportunitiesColumns} data={opportunitiesData} />}
                        </CardContent>
                        {/* <ShowAllTagsDialog open={openShowAllTags} setOpen={setOpenShowAllTags} tagsData={tagsData} /> */}
                        {/* <DeleteConfirmDialog open={openDelete} setOpen={setOpenDelete} /> */}
                    </Card>
                    <DataTableNewPagination
                        table={oppTable}
                        page={page}
                        setPage={(p) => {
                            setPage(p);
                            const lastPage = metaData?.meta?.last_page ?? 1;
                            if (p < lastPage) {
                                queryClient.prefetchQuery({
                                    queryKey: ["opportunities", "page", p + 1, oppFilters], // ✅ Add oppFilters
                                    queryFn: () => getOpportunityByPage(p + 1, oppFilters), // ✅ Pass filters
                                });
                            }
                        }}
                        fetchMeta={async (currentFilters) => {
                            // ✅ Build params from currentFilters
                            let params: any = {};

                            if (currentFilters?.selectedPipeline) {
                                params.pipline_id = currentFilters.selectedPipeline;
                            }

                            if (currentFilters?.search?.opportunity_name) {
                                params.opportunity_name = currentFilters.search.opportunity_name;
                            }

                            const res = await getOpportunityMetaData(params);
                            if (res?.meta) {
                                setMetaData({ meta: res.meta, links: res.links });
                            }
                            return res as MetaShape;
                        }}
                        fetchPage={async (p: number, currentFilters) => {
                            // ✅ Build params from currentFilters
                            let params: any = { page: p };

                            if (currentFilters?.selectedPipeline) {
                                params.pipline_id = currentFilters.selectedPipeline;
                            }

                            if (currentFilters?.search?.opportunity_name) {
                                params.opportunity_name = currentFilters.search.opportunity_name;
                            }

                            const res = await getOpportunityByPage(p, params);
                            setOpportunities(res);
                            return res;
                        }}
                        moduleKey="opportunities"
                        filters={oppFilters} // ✅ Pass filters prop
                    />
                </>
                ) :
                (
                    <>
                        <Card className="w-full rounded-xl shadow-sm py-[-1px] mr-[30px] ">
                            <CardContent className="p-0">
                                <TableToolbar selectedRowsData={selectedRows} type="pipeline" setViewValue={setViewValue} />
                                {pipelineData.length === 0 ? <div className="text-center text-muted-foreground h-[200px] flex items-center justify-center">
                                    {/* <p className="text-sm mt-2">No pipeline found.</p> */}

                                    <EmptyCardState
                                        imageSrc={showEmptyIconPipeline}
                                        title="No pipeline found"
                                    />

                                </div> : <CommonTable<Pipeline> columns={pipelineColumns} data={pipelineData} />}
                            </CardContent>
                            {/* <ShowAllTagsDialog open={openShowAllTags} setOpen={setOpenShowAllTags} tagsData={tagsData} /> */}
                            {/* <DeleteConfirmDialog open={openDelete} setOpen={setOpenDelete} /> */}
                        </Card>
                        <DataTableNewPagination 
                            table={pipTable}
                            page={page}
                            setPage={(p) => {
                                setPage(p);
                                const lastPage = metaData?.meta?.last_page ?? 1;
                                if (p < lastPage) {
                                    queryClient.prefetchQuery({
                                        queryKey: ["pipeline", "page", p + 1, pipFilters], // ✅ Add filters
                                        queryFn: () => getPipelineByPage(p + 1, pipFilters), // ✅ Pass filters
                                    });
                                }
                            }}
                            fetchMeta={async (currentFilters) => {
                                // ✅ Build params from currentFilters
                                let params: any = {};

                                if (currentFilters?.selectedPipeline) {
                                    params.pipline_id = currentFilters.selectedPipeline;
                                }

                                if (currentFilters?.search?.name) {
                                    params.name = currentFilters.search.name;
                                } else if (currentFilters?.search?.opportunity_name) {
                                    params.opportunity_name = currentFilters.search.opportunity_name;
                                }

                                const res = await getPipelineMetaData(params);
                                if (res?.meta) {
                                    setMetaData({ meta: res.meta, links: res.links });
                                }
                                return res as MetaShape;
                            }}
                            fetchPage={async (p: number, currentFilters) => {
                                // ✅ Build params from currentFilters
                                let params: any = { page: p };

                                if (currentFilters?.selectedPipeline) {
                                    params.pipline_id = currentFilters.selectedPipeline;
                                }

                                if (currentFilters?.search?.name) {
                                    params.name = currentFilters.search.name;
                                } else if (currentFilters?.search?.opportunity_name) {
                                    params.opportunity_name = currentFilters.search.opportunity_name;
                                }

                                const res = await getPipelineByPage(p, params);
                                setPipelineData(res);
                                return res;
                            }}
                            moduleKey="pipeline"
                            filters={pipFilters} // ✅ Pass filters prop
                        />
                    </>
                )}
        </div>
    )
}
